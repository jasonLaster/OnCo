import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { cancerReasoningView, drugReasoningView, figureOf, modeledEntities, trialReasoningView } from "./entity-views";
import { graphSha256 } from "./proof-handle";
import { GRADE_TIERS } from "./reasoner";

/**
 * The argument graph entity views: complete for the records the graph is about, empty for every other record,
 * and built deterministically from the graph and reasoner.
 */
const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const TIERS = [...GRADE_TIERS, "untested"];

describe("which records the graph models", () => {
  const m = modeledEntities();
  console.info(`modeled records: ${m.trials.length} trials, ${m.drugs.length} medicines, ${m.cancers.length} cancers (${m.cancers.join(", ")})`);

  it("holds the flagship trials, medicines and cancers", () => {
    for (const id of ["katherine", "olympia", "adaura", "monarche", "keynote-522"]) expect(m.trials, id).toContain(id);
    for (const id of ["osimertinib", "trastuzumab-deruxtecan", "abemaciclib", "capecitabine", "pembrolizumab"]) expect(m.drugs, id).toContain(id);
    for (const id of ["breast-cancer", "tnbc", "nsclc", "lung-cancer", "ovarian", "prostate"]) expect(m.cancers, id).toContain(id);
  });

  it("every id is a record of the kind the section renders on", () => {
    const g = graph();
    for (const id of m.trials) expect(g.get(id)?.kind, id).toBe("trial");
    for (const id of m.drugs) expect(g.get(id)?.kind, id).toBe("drug");
    for (const id of m.cancers) expect(g.get(id)?.kind, id).toBe("cancer");
    expect(m.trials.length + m.drugs.length + m.cancers.length).toBeGreaterThan(100);
  });

  it("models only records the graph cites, so unmodeled records pay nothing", () => {
    // Previously this checked `m.drugs.length / drugs < 0.1`, which broke as legitimate slice coverage crossed 10%
    // of corpus drugs (54 slices). Measure what actually protects unmodeled pages: every modeled id carries a real
    // view, and every unmodeled trial, drug and cancer resolves to null / false in O(1) without rendering a section.
    const g = graph();
    const trialSet = new Set(m.trials), drugSet = new Set(m.drugs), cancerSet = new Set(m.cancers);
    for (const t of g.kind("trial")) {
      if (!trialSet.has(t.id)) expect(trialReasoningView(t.id), t.id).toBeNull();
    }
    for (const d of g.kind("drug")) {
      if (!drugSet.has(d.id)) expect(drugReasoningView(d.id), d.id).toBeNull();
    }
    for (const c of g.kind("cancer")) {
      if (!cancerSet.has(c.id)) expect(cancerReasoningView(c.id), c.id).toBeNull();
    }
    expect(g.kind("trial").length - m.trials.length).toBeGreaterThan(0);
    expect(g.kind("drug").length - m.drugs.length).toBeGreaterThan(0);
    expect(g.kind("cancer").length - m.cancers.length).toBeGreaterThan(0);
  });
});

describe("trial views", () => {
  for (const id of ["katherine", "olympia", "adaura", "monarche"]) {
    it(`${id}: ordered data cuts ending in the latest, graded claims, and freshness`, () => {
      const v = trialReasoningView(id)!;
      expect(v, id).not.toBeNull();
      expect(v.supersessionChains.length, "has a chain of updated results").toBeGreaterThan(0);
      const ag = argumentGraph();
      for (const chain of v.supersessionChains) {
        expect(chain.cuts.length).toBeGreaterThanOrEqual(2);
        // Oldest first: each cut is replaced by the next, and only the last is the head.
        chain.cuts.forEach((cut, i) => {
          expect(cut.isHead, `${cut.resultId} head`).toBe(i === chain.cuts.length - 1);
          if (i > 0) expect(ag.supersededBy(chain.cuts[i - 1].resultId), `${chain.cuts[i - 1].resultId} is replaced by the next row`).toBe(cut.resultId);
          expect(cut.figure, `${cut.resultId} states a figure`).not.toBe("");
          expect(cut.pubmedUrl).toMatch(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/$/);
          expect(cut.endpoint.length).toBeGreaterThan(0);
        });
      }
      expect(v.claims.length, "claims cite this trial").toBeGreaterThan(0);
      for (const c of v.claims) {
        expect(TIERS, c.id).toContain(c.tier);
        expect(c.ledger.length, `${c.id} carries its ledger`).toBeGreaterThan(0);
        expect(c.downgrades.every((d) => d.steps > 0), c.id).toBe(true);
        expect(c.trials, c.id).toContain(id);
      }
      // Sorted from the most to the least certain.
      const order = (c: { tier: string }) => TIERS.indexOf(c.tier);
      for (let i = 1; i < v.claims.length; i++) expect(order(v.claims[i - 1])).toBeLessThanOrEqual(order(v.claims[i]));
    });
  }

  it("KATHERINE has no alert now, but the earlier iDFS estimate triggers one", () => {
    expect(trialReasoningView("katherine")!.freshnessAlerts).toEqual([]);
    const corpus = graph();
    const alerts = argumentGraph().auditTrialFreshness({
      kind: (kind) => corpus.kind(kind),
      get: (id) => id === "katherine" ? { ...corpus.must(id), result: "iDFS HR 0.50 and OS HR 0.66." } : corpus.get(id),
    });
    expect(alerts.filter((a) => a.trial === "katherine")).toMatchObject([{
      status: "stale-figures", latest: "katherine-idfs-hr-itt-2025", detail: expect.stringContaining("0.5 from katherine-idfs-hr-itt-2019"),
    }]);
  });

  it("projects the freshness audit onto the corresponding trial views", () => {
    const alerts = argumentGraph().auditTrialFreshness(graph());
    for (const id of modeledEntities().trials) {
      expect(trialReasoningView(id)!.freshnessAlerts, id).toEqual(alerts.filter((a) => a.trial === id));
    }
  });

  it("a trial's uncited null strata come from the closure audit and name this trial", () => {
    const withGaps = modeledEntities().trials.map((t) => trialReasoningView(t)!).filter((v) => v.uncitedNullStrata.length);
    expect(withGaps.length, "at least one modeled trial has an uncited stratum").toBeGreaterThan(0);
    const gap = withGaps[0].uncitedNullStrata[0];
    expect(gap.interval.lower).toBeLessThan(1);
    expect(gap.interval.upper).toBeGreaterThan(1);
  });

  it("states a figure only from the result's own fields", () => {
    const ag = argumentGraph();
    const hr = [...ag.results.values()].find((r) => r.result.kind === "relative-effect" && r.result.confidenceInterval)!;
    const r = hr.result as Extract<typeof hr.result, { kind: "relative-effect" }>;
    const text = figureOf(hr.result);
    expect(text).toContain(String(r.estimate));
    expect(text).toContain(String(r.confidenceInterval!.lower));
    expect(text).toContain(String(r.confidenceInterval!.upper));
    // The confidence level is stated only when the result states it.
    expect(/95% CI/.test(text)).toBe(r.confidenceInterval!.levelPercent === 95);
  });
});

describe("medicine views", () => {
  for (const id of ["osimertinib", "trastuzumab-deruxtecan", "abemaciclib", "capecitabine"]) {
    it(`${id}: claims grouped by cancer and kind, each graded`, () => {
      const v = drugReasoningView(id)!;
      expect(v, id).not.toBeNull();
      expect(v.byCancer.length).toBeGreaterThan(0);
      let counted = 0;
      for (const c of v.byCancer) {
        expect(graph().get(c.cancer)?.kind, `${c.cancer} is a corpus cancer`).toBe("cancer");
        for (const x of c.efficacy) { expect(["effect", "translation", "rate"]).toContain(x.kind); expect(x.endpoint).not.toBe("overall-survival"); }
        for (const x of c.overallSurvival) expect(x.endpoint).toBe("overall-survival");
        for (const x of c.safety) expect(x.kind).toBe("safety");
        for (const x of c.absence) expect(x.kind).toBe("absence");
        for (const x of [...c.efficacy, ...c.overallSurvival, ...c.safety, ...c.absence]) { counted++; expect(TIERS).toContain(x.tier); expect(x.cancer).toBe(c.cancer); }
        for (const nct of c.ongoingTrials) expect(nct).toMatch(/^NCT\d{8}$/);
      }
      expect(counted).toBe(v.claimCount);
      expect(v.decisionModels.length, "offered in a decision model").toBeGreaterThan(0);
    });
  }

  it("osimertinib states what no trial has tested", () => {
    expect(drugReasoningView("osimertinib")!.byCancer.flatMap((c) => c.absence).length).toBeGreaterThan(0);
  });

  it("the registered trials a search found are listed once per cancer and link to the registry", () => {
    const withTrials = modeledEntities().drugs.find((d) => drugReasoningView(d)!.byCancer.some((c) => c.ongoingTrials.length))!;
    expect(withTrials, "some modeled medicine has a registered trial").toBeDefined();
    const v = drugReasoningView(withTrials)!;
    for (const c of v.byCancer) expect(new Set(c.ongoingTrials).size).toBe(c.ongoingTrials.length);
    expect(v.byCancer.some((c) => c.ongoingTrials.some((nct) => /^NCT\d+$/.test(nct)))).toBe(true);
  });
});

describe("cancer views", () => {
  for (const id of ["breast-cancer", "nsclc", "ovarian", "prostate", "tnbc"]) {
    it(`${id}: models, a tier count that adds up, and at most five open questions`, () => {
      const v = cancerReasoningView(id)!;
      expect(v, id).not.toBeNull();
      expect(v.models.length).toBeGreaterThan(0);
      expect(Object.values(v.tiers).reduce((a, b) => a + b, 0)).toBe(v.claimCount);
      expect(v.openQuestions.length).toBeLessThanOrEqual(5);
      expect(new Set(v.openQuestions.map((q) => `${q.kind}/${q.id}`)).size, "no question listed twice").toBe(v.openQuestions.length);
      expect(v.weakestClaims.length).toBeLessThanOrEqual(5);
      for (const c of v.weakestClaims) expect(["low", "very-low"]).toContain(c.tier);
      for (let i = 1; i < v.openQuestions.length; i++) expect(v.openQuestions[i - 1].unblocksOptions).toBeGreaterThanOrEqual(v.openQuestions[i].unblocksOptions);
      for (const m of v.models) if (m.tool) expect(m.tool.href).toBe(`/tools/${m.tool.id}/`);
    });
  }

  it("a family page counts its subtypes, and a subtype with a receptor definition reads only the claims that name it", () => {
    const family = cancerReasoningView("breast-cancer")!, tnbc = cancerReasoningView("tnbc")!, lung = cancerReasoningView("lung-cancer")!, nsclc = cancerReasoningView("nsclc")!;
    expect(family.covers.length).toBeGreaterThan(1);
    expect(tnbc.claimCount).toBeLessThan(family.claimCount);
    for (const m of tnbc.models) expect(m.cancer).toBe("breast-cancer");
    // Surgery claims name no receptor group, so a triple-negative page does not claim them.
    expect(tnbc.models.map((m) => m.id)).not.toContain("breast-surgery-decision");
    expect(tnbc.models.map((m) => m.id)).toContain("metastatic-tnbc-sequencing-decision");
    expect(lung.claimCount).toBeGreaterThanOrEqual(nsclc.claimCount);
  });
});

describe("records the graph does not model", () => {
  it("get null, not an empty view", () => {
    expect(trialReasoningView("a-trial-that-does-not-exist")).toBeNull();
    expect(drugReasoningView("a-drug-that-does-not-exist")).toBeNull();
    expect(cancerReasoningView("a-cancer-that-does-not-exist")).toBeNull();
    const m = modeledEntities();
    const g = graph();
    const trial = g.kind("trial").find((t) => !m.trials.includes(t.id))!;
    const drug = g.kind("drug").find((d) => !m.drugs.includes(d.id))!;
    const cancer = g.kind("cancer").find((c) => !m.cancers.includes(c.id))!;
    expect([trialReasoningView(trial.id), drugReasoningView(drug.id), cancerReasoningView(cancer.id)]).toEqual([null, null, null]);
  });
});

describe("the index is built once", () => {
  it("returns the same view object for the same id, and a lookup costs a map read", () => {
    expect(trialReasoningView("katherine")).toBe(trialReasoningView("katherine"));
    expect(drugReasoningView("osimertinib")).toBe(drugReasoningView("osimertinib"));
    expect(cancerReasoningView("nsclc")).toBe(cancerReasoningView("nsclc"));
    const t0 = performance.now();
    for (let i = 0; i < 20_000; i++) { trialReasoningView("katherine"); drugReasoningView("osimertinib"); cancerReasoningView("nsclc"); trialReasoningView("not-a-trial"); }
    // 80,000 lookups: a static export renders about 25,000 pages and each does one.
    expect(performance.now() - t0, "ms for 80,000 lookups").toBeLessThan(250);
  });
});

