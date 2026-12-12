import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { trialReasoningView } from "./entity-views";
import { auditTrialProseAlignment, headlineFor, supersessionChainsFor, tracedTrials, type OutcomeCorpus } from "./trial-outcomes";

/**
 * The trial-outcome engine over the real graph: the headline result of a trial at its latest data cut, the cuts it
 * replaced, the verbatim span it was read from, and whether the trial record's own summary still quotes a replaced cut.
 */

const g = argumentGraph();
const corpus = graph() as unknown as OutcomeCorpus;
// Keep the real papers and supersession chains, but simulate trial summaries written before the updates.
const earlierResults = new Map([
  ["adaura", "OS HR 0.49."],
  ["ev-302", "OS HR 0.47."],
  ["chaarted", "OS HR 0.61 initially and 0.72 at longer follow-up."],
  ["katherine", "iDFS HR 0.50 and OS HR 0.66."],
]);
const earlierCorpus: OutcomeCorpus = {
  kind: (kind) => corpus.kind(kind),
  get: (id) => earlierResults.has(id) ? { kind: "trial", result: earlierResults.get(id) } : corpus.get(id),
};

// The Lancet prints a decimal point as a middle dot (HR 0·55), and a source may set `decimalSeparator: ","`.
const numbersIn = (text: string) => [...text.replace(/(\d)·(?=\d)/g, "$1.").replace(/(\d),(?=\d{3}\b)/g, "$1").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

describe("headlineFor: the head cuts of the trials Waves 6F and 6H named", () => {
  it("ADAURA: overall survival is HR 0.52 from 2026, replacing the 2023 HR 0.49 in the earlier report", () => {
    const h = headlineFor("adaura");
    expect(h.traced).toBe(true);
    const os = h.cuts.find((c) => c.endpoint === "Overall survival")!;
    expect(os).toMatchObject({ resultId: "adaura-os-hr-itt-2026", figure: "HR 0.52 (95% CI 0.39 to 0.71)", year: 2026, pmid: "42732874", pubmedUrl: "https://pubmed.ncbi.nlm.nih.gov/42732874/", primary: false });
    expect(os.doiUrl).toMatch(/^https:\/\/doi\.org\/10\./);
    expect(os.sourceSpan.text).toContain("0.52");
    expect(os.replaces).toEqual([{ label: "HR 0.49 (95.03% CI 0.34 to 0.7), 2023", resultId: "adaura-os-hr-itt-2023", year: 2023, pmid: "37272535" }]);
    // The primary endpoint (disease-free survival) comes first, overall survival after it.
    expect(h.cuts[0]).toMatchObject({ endpoint: "Disease-free survival", primary: true });
    expect(h.supersededInProse).toBe(false);
    expect(h.prose).toContain("HR 0.52");
    expect(h.staleFigures).toEqual([]);
  });

  it("recognises the earlier ADAURA estimate in a stale summary", () => {
    const h = headlineFor("adaura", { g, corpus: earlierCorpus });
    expect(h.supersededInProse).toBe(true);
    expect(h.staleFigures).toEqual([{ figure: 0.49, resultId: "adaura-os-hr-itt-2023", year: 2023, head: "adaura-os-hr-itt-2026" }]);
  });

  it("KATHERINE: invasive disease-free survival 0.54 (2025) replaced 0.50; overall survival 0.66 has no earlier cut", () => {
    const h = headlineFor("katherine");
    expect(h.cuts.map((c) => [c.resultId, c.figure, c.primary])).toEqual([
      ["katherine-idfs-hr-itt-2025", "HR 0.54 (95% CI 0.44 to 0.66)", true],
      ["katherine-os-hr-itt-2025", "HR 0.66 (95% CI 0.51 to 0.87)", false],
    ]);
    expect(h.cuts[0].replaces?.map((r) => r.resultId)).toEqual(["katherine-idfs-hr-itt-2019"]);
    expect(h.cuts[1].replaces).toBeUndefined();
    expect(h.staleFigures).toEqual([]);
    expect(headlineFor("katherine", { g, corpus: earlierCorpus }).staleFigures.map((s) => s.figure)).toEqual([0.5]);
  });

  it("CHAARTED: overall survival 0.78 at ten years replaced 0.72 (2018) and 0.61 (2015), nearest first", () => {
    const h = headlineFor("chaarted");
    expect(h.cuts).toHaveLength(1);
    expect(h.cuts[0]).toMatchObject({ resultId: "chaarted-os-10y", figure: "HR 0.78 (95% CI 0.66 to 0.93)", primary: true });
    expect(h.cuts[0].replaces!.map((r) => [r.resultId, r.year])).toEqual([["chaarted-os-2018", 2018], ["chaarted-os-2015", 2015]]);
    expect(h.history).toHaveLength(1);
    expect(h.history[0].cuts.map((c) => c.resultId)).toEqual(["chaarted-os-2015", "chaarted-os-2018", "chaarted-os-10y"]);
    expect(h.history[0].cuts.map((c) => c.isHead)).toEqual([false, false, true]);
    // A subgroup is never a head cut: high-volume disease has its own chain, which the trial page shows and the headline does not.
    expect(h.cuts.map((c) => c.resultId)).not.toContain("chaarted-os-high-volume-10y");
  });

  it("EV-302: both co-primary endpoints at the 2025 cut, overall survival 0.51 replacing 0.47", () => {
    const h = headlineFor("ev-302");
    expect(h.cuts.map((c) => [c.endpoint, c.figure, c.primary])).toEqual([
      ["Overall survival", "HR 0.51 (95% CI 0.43 to 0.61)", true],
      ["Progression-free survival", "HR 0.48 (95% CI 0.41 to 0.57)", true],
    ]);
    expect(h.staleFigures).toEqual([]);
    expect(headlineFor("ev-302", { g, corpus: earlierCorpus }).staleFigures).toEqual([{ figure: 0.47, resultId: "uro-ev-os-initial", year: 2024, head: "uro-ev-os" }]);
  });

  it("a trial the graph holds no result for is not traced and has no cuts", () => {
    expect(headlineFor("no-such-trial")).toMatchObject({ traced: false, cuts: [], history: [], supersededInProse: false, staleFigures: [] });
  });
});

describe("every head cut, for every traced trial", () => {
  const trials = tracedTrials();
  it("covers the traced trials", () => { expect(trials.length).toBeGreaterThan(80); });

  it("is the latest cut on the trial's root cohort, read from a verbatim span that prints its estimate", () => {
    for (const t of trials) {
      for (const c of headlineFor(t).cuts) {
        expect(g.supersededBy(c.resultId), c.resultId).toBeUndefined();
        const r = g.results.get(c.resultId)!.result as { kind: string; estimate?: number; cohort?: string; subgroup?: unknown };
        expect(r.kind, c.resultId).toBe("relative-effect");
        expect(r.subgroup, c.resultId).toBeUndefined();
        expect(g.cohorts.get(r.cohort!)?.trial, c.resultId).toBe(t);
        expect(c.sourceSpan.text.length, c.resultId).toBeGreaterThan(0);
        const comma = (g.results.get(c.resultId)!.result as { source?: { decimalSeparator?: string } }).source?.decimalSeparator === ",";
        expect(numbersIn(comma ? c.sourceSpan.text.replace(/(\d),(?=\d)/g, "$1.") : c.sourceSpan.text).some((n) => Math.abs(n - r.estimate!) < 1e-9), `${c.resultId} span prints ${r.estimate}`).toBe(true);
        expect(c.pubmedUrl).toBe(`https://pubmed.ncbi.nlm.nih.gov/${c.pmid}/`);
        if (c.doi) expect(c.doiUrl).toBe(`https://doi.org/${c.doi}`);
        // Each replaced cut is a real earlier cut of this one, in the order the chain gives.
        let cur = c.resultId;
        for (const e of c.replaces ?? []) {
          expect((g.results.get(cur)!.result as { supersedes?: string }).supersedes, cur).toBe(e.resultId);
          expect(e.label, e.resultId).not.toMatch(/[a-z]+-[a-z0-9-]+-\d{4}/);
          cur = e.resultId;
        }
      }
    }
  });

  it("orders the primary endpoint first and holds one cut per endpoint", () => {
    for (const t of trials) {
      const cuts = headlineFor(t).cuts;
      const firstSecondary = cuts.findIndex((c) => !c.primary);
      if (firstSecondary >= 0) expect(cuts.slice(firstSecondary).every((c) => !c.primary), t).toBe(true);
      expect(new Set(cuts.map((c) => c.endpoint.toLowerCase())).size, t).toBe(cuts.length);
    }
  });

  it("calls a summary stale only for a figure it prints that a replaced cut reported and the head cut did not", () => {
    for (const t of trials) {
      const h = headlineFor(t);
      expect(h.supersededInProse, t).toBe(h.staleFigures.length > 0);
      for (const s of h.staleFigures) {
        expect(numbersIn(h.prose ?? "").some((n) => Math.abs(n - s.figure) < 1e-9), `${t} ${s.figure}`).toBe(true);
        expect(h.cuts.some((c) => c.resultId === s.head && c.replaces?.some((r) => r.resultId === s.resultId)), `${t} ${s.resultId}`).toBe(true);
      }
    }
  });
});

describe("auditTrialProseAlignment", () => {
  const rows = auditTrialProseAlignment(g, corpus);
  it("keeps published trial results free of superseded estimates", () => {
    expect(rows.filter((r) => r.status === "stale" || r.status === "mixed").map((r) => r.detail)).toEqual([]);
  });

  it("shows a current estimate in each refreshed summary and cites every head cut in its outcome table", () => {
    // The prose audit alone would pass if every number disappeared. Check the source too, since
    // a different endpoint or subgroup can have the same hazard ratio as the latest report.
    const refreshed = [
      "adaura", "arches", "bilcap", "chaarted", "checkmate-214", "checkmate-238", "checkmate-274",
      "destiny-breast03", "eortc-26981", "espac-4", "ev-302", "her2climb", "javelin-bladder-100",
      "katherine", "keynote-564", "keynote-671", "monarche", "mosaic", "natalee", "olympia",
      "pallas-penelope-b", "paola-1", "polarix", "postmonarch", "preopanc", "prodige-24", "psmafore",
      "relativity-047", "scot", "solo-1", "starglo", "sysucc-001", "transform",
    ];
    for (const id of refreshed) {
      const trial = graph().must(id);
      if (trial.kind !== "trial") throw new Error(id);
      const stated = numbersIn(trial.result ?? "");
      const estimates = headlineFor(id).cuts.map((cut) => {
        const result = g.results.get(cut.resultId)!.result;
        if (result.kind !== "relative-effect" || result.measure !== "hazard-ratio") throw new Error(cut.resultId);
        const row = trial.outcomes.find((o) => o.hr === result.estimate && (
          o.source === cut.pubmedUrl || (cut.doi && o.source?.toLowerCase().endsWith("/" + cut.doi.toLowerCase()))
        ));
        expect(row, cut.resultId).toBeDefined();
        const ci = result.confidenceInterval;
        if (ci?.levelPercent === 95) expect(row?.ci, cut.resultId).toEqual([ci.lower, ci.upper]);
        return result.estimate;
      });
      expect(estimates.some((estimate) => stated.includes(estimate)), id).toBe(true);
    }
  });

  it("names the trial summaries still quoting a replaced cut, with the figure, the cut and the latest", () => {
    const simulated = auditTrialProseAlignment(g, earlierCorpus);
    const row = (t: string) => simulated.find((r) => r.trial === t)!;
    expect(row("adaura")).toMatchObject({ status: "stale" });
    expect(row("adaura").detail).toContain("prints 0.49 from adaura-os-hr-itt-2023 (2023); the latest cut is adaura-os-hr-itt-2026 (HR 0.52 (95% CI 0.39 to 0.71))");
    expect(row("ev-302").status).toBe("stale");
    expect(row("chaarted").staleFigures.map((s) => s.figure).sort()).toEqual([0.61, 0.72]);
    // KATHERINE prints its current overall-survival figure beside its replaced iDFS figure.
    expect(row("katherine").status).toBe("mixed");
  });

  it("reads a summary that prints no replaced figure as aligned", () => {
    expect(rows.find((r) => r.trial === "keynote-522")?.status).toBe("aligned");
    for (const r of rows) expect(r.status === "aligned" || r.status === "no-prose", r.trial).toBe(r.staleFigures.length === 0);
  });
});

describe("the trial page reads the same chains", () => {
  it("entity-views' supersession chains are the engine's", () => {
    for (const t of ["adaura", "katherine", "chaarted", "ev-302", "olympia"]) {
      expect(trialReasoningView(t)!.supersessionChains, t).toEqual(supersessionChainsFor(t));
    }
    for (const t of ["adaura", "chaarted"]) {
      const heads = new Set(supersessionChainsFor(t).map((c) => c.cuts[c.cuts.length - 1].resultId));
      for (const h of headlineFor(t).history) expect(heads.has(h.cuts[h.cuts.length - 1].resultId), t).toBe(true);
    }
  });
});
