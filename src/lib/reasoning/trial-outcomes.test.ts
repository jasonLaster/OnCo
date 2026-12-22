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

// CURB (PMC10880046, Results) prints HR 0∙53 with U+2219. Match the decimal
// dots recognized by numericText, but only between digits in a verbatim span.
const numbersIn = (text: string) => [...text.replace(/(\d)[·∙⋅](?=\d)/g, "$1.").replace(/(\d),(?=\d{3}\b)/g, "$1").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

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
    expect(h.staleFigures).toHaveLength(1);
    expect(h.staleMatches).toEqual([
      { field: "result", figure: 0.49, resultId: "adaura-os-hr-itt-2023", year: 2023, head: "adaura-os-hr-itt-2026" },
      { field: "result", figure: 0.49, resultId: "adaura-os-hr-stage-ii-iiia-2023", year: 2023, head: "adaura-os-hr-stage-ii-iiia-2026" },
    ]);
  });

  it("KATHERINE: invasive disease-free survival 0.54 (2025) replaced 0.50; overall survival 0.66 has no earlier cut", () => {
    const h = headlineFor("katherine");
    expect(h.cuts.filter(c => c.headline).map((c) => [c.resultId, c.figure, c.primary])).toEqual([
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
    expect(h.cuts.filter(c => c.headline)).toHaveLength(1);
    expect(h.cuts[0]).toMatchObject({ resultId: "chaarted-os-10y", figure: "HR 0.78 (95% CI 0.66 to 0.93)", primary: true });
    expect(h.cuts[0].replaces!.map((r) => [r.resultId, r.year])).toEqual([["chaarted-os-2018", 2018], ["chaarted-os-2015", 2015]]);
    expect(h.history).toEqual(expect.arrayContaining([expect.objectContaining({ population: h.cuts[0].population })]));
    expect(h.history[0].cuts.map((c) => c.resultId)).toEqual(["chaarted-os-2015", "chaarted-os-2018", "chaarted-os-10y"]);
    expect(h.history[0].cuts.map((c) => c.isHead)).toEqual([false, false, true]);
    expect(h.cuts.find(c => c.resultId === "chaarted-os-high-volume-10y")).toMatchObject({
      headline: false, scope: "sub-cohort",
    });
  });

  it("EV-302: both co-primary endpoints at the 2025 cut, overall survival 0.51 replacing 0.47", () => {
    const h = headlineFor("ev-302");
    expect(h.cuts.filter(c => c.headline).map((c) => [c.endpoint, c.figure, c.primary])).toEqual([
      ["Overall survival", "HR 0.51 (95% CI 0.43 to 0.61)", true],
      ["Progression-free survival", "HR 0.48 (95% CI 0.41 to 0.57)", true],
    ]);
    expect(h.staleFigures).toEqual([]);
    expect(headlineFor("ev-302", { g, corpus: earlierCorpus }).staleFigures).toEqual([{ field: "result", figure: 0.47, resultId: "uro-ev-os-initial", year: 2024, head: "uro-ev-os" }]);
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
        if (!c.headline) {
          expect(c.scope === "sub-cohort" || !!c.replaces?.length, c.resultId).toBe(true);
          continue;
        }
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
      const cuts = headlineFor(t).cuts.filter(c => c.headline);
      const firstSecondary = cuts.findIndex((c) => !c.primary);
      if (firstSecondary >= 0) expect(cuts.slice(firstSecondary).every((c) => !c.primary), t).toBe(true);
      expect(new Set(cuts.map((c) => c.endpoint.toLowerCase())).size, t).toBe(cuts.length);
    }
  });

  it("calls a summary stale only for a figure it prints that a replaced cut reported and the head cut did not", () => {
    for (const t of trials) {
      const h = headlineFor(t);
      expect(h.supersededInProse, t).toBe(h.staleFigures.length > 0);
      for (const s of h.staleMatches) {
        expect(numbersIn(h.fields[s.field] ?? "").some((n) => Math.abs(n - s.figure) < 1e-9), `${t} ${s.figure}`).toBe(true);
        expect(h.cuts.some((c) => c.resultId === s.head && c.replaces?.some((r) => r.resultId === s.resultId)), `${t} ${s.resultId}`).toBe(true);
      }
    }
  });
});

describe("auditTrialProseAlignment", () => {
  const rows = auditTrialProseAlignment(g, corpus);
  it("keeps the original trial-wide headline result gate free of superseded estimates", () => {
    expect(rows.filter(r => r.field === "result" && r.staleFigures.some(s =>
      r.heads.some(c => c.headline && c.resultId === s.head))).map(r => r.detail)).toEqual([]);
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
      const estimates = headlineFor(id).cuts.filter(c => c.headline).map((cut) => {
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
    for (const r of rows) expect(r.status === "aligned" || r.status === "attributed-history" || r.status === "no-prose", r.trial).toBe(r.staleFigures.length === 0);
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

describe("full cohort and prose coverage", () => {
  it("covers every supersession head once, keeping parallel arms and nested cohorts separate", () => {
    for (const id of tracedTrials()) {
      const h = headlineFor(id);
      expect(new Set(h.cuts.map(c => c.resultId)).size, id).toBe(h.cuts.length);
      const heads = (chains: typeof h.history) => chains.map(c => c.cuts.at(-1)!.resultId).sort();
      expect(heads(h.history), id).toEqual(heads(supersessionChainsFor(id)));
    }
    expect(headlineFor("neo-aegis").cuts).toContainEqual(expect.objectContaining({ scope: "sub-cohort", resultId: "oes-neo-os" }));
    expect(headlineFor("sequoia").cuts).toContainEqual(expect.objectContaining({ scope: "sub-cohort", resultId: "cll-sequoia-pfs-hr-2025" }));
  });

  it("attributes repeated and mixed figures to the correct field, even without a result sentence", () => {
    const custom: OutcomeCorpus = {
      kind: () => [],
      get: id => id === "checkmate-648" ? { kind: "trial", summary: "HR 0.54 and 0.64", tldr: "HR 0.54 then 0.62" }
        : id === "sequoia" ? { kind: "trial", result: "HR 0.42", summary: "HR 0.29" } : undefined,
    };
    const rows = auditTrialProseAlignment(g, custom);
    const cm = rows.filter(r => r.trial === "checkmate-648");
    expect(cm.map(r => [r.field, r.status])).toEqual([["result", "no-prose"], ["summary", "stale"], ["tldr", "mixed"]]);
    expect(cm[1].staleFigures.map(s => s.head).sort()).toEqual(["oes-nc-pos", "oes-ni-pos"]);
    expect(cm[2].staleFigures).toMatchObject([{ field: "tldr", figure: 0.54 }]);
    expect(rows.find(r => r.trial === "sequoia" && r.field === "result")?.staleFigures)
      .toMatchObject([{ field: "result", figure: 0.42, head: "cll-sequoia-pfs-hr-2025" }]);
    expect(rows.find(r => r.trial === "sequoia" && r.field === "summary")?.status).toBe("aligned");
  });

  it("does not report a current confidence bound as a stale point estimate", () => {
    expect(headlineFor("imbrave050").staleFigures.filter(s => s.field === "result")).toEqual([]);
  });
});

describe("attributed history and structured estimates", () => {
  function audit(id: string, result: string, outcomes: { endpoint: string; hr: number }[] = []) {
    const custom: OutcomeCorpus = {
      kind: k => corpus.kind(k),
      get: trial => trial === id ? { kind: "trial", result, outcomes } : undefined,
    };
    return auditTrialProseAlignment(g, custom).find(r => r.trial === id && r.field === "result")!;
  }

  it("keeps attributed interim results out of stale warnings without excusing unqualified repetitions", () => {
    const history = "At the 2021 interim analysis OS HR was 0.66; at final analysis OS HR was 0.79.";
    expect(audit("clear", history)).toMatchObject({ status: "attributed-history", staleFigures: [], attributedHistory: [{ figure: 0.66 }] });
    expect(audit("clear", history + " OS HR 0.66.").status).toBe("mixed");
    expect(audit("clear", "OS HR 0.66 and 0.79.").status).toBe("mixed");
  });

  it("keeps coincident OS and EFS percentages separate without hiding stale repeats", () => {
    const os = "7-year OS 85.1% vs 77.2%.";
    expect(audit("keynote-522", os).staleFigures).toEqual([]);
    for (const extra of ["EFS of 77.2%.", "The estimate was 77.2%."]) {
      expect(audit("keynote-522", os + " " + extra).staleFigures).toContainEqual(
        expect.objectContaining({ resultId: "kn522-asia-efs-36m", figure: 77.2 }));
    }
  });

  it("distinguishes a labelled earlier landmark from figures silently carried forward", () => {
    expect(audit("opra", "At three years disease-free survival was 76% in both arms.")).toMatchObject({
      status: "attributed-history", acrossLandmark: [{ figure: 76 }], staleFigures: [],
    });
    expect(audit("opra", "At five years disease-free survival was 76% in both arms.").status).toBe("stale");
  });

  it("reads an interval in context, even when a separate point estimate repeats its bound", () => {
    const sentence = "OS HR 0.52 (95% CI 0.49 to 0.71).";
    expect(audit("adaura", sentence).status).toBe("aligned");
    expect(audit("adaura", "OS HR 0.52 (lower confidence bound 0.49).").status).toBe("aligned");
    expect(audit("adaura", sentence + " OS HR 0.49.").status).toBe("mixed");
  });

  it("recognises dated endpoint comparisons only when the earlier source supports that time", () => {
    const next = " Four-year failure-free survival was 82% versus 70% (HR 0.63).";
    expect(audit("triangle", "Three-year failure-free survival HR 0.52." + next).status).toBe("attributed-history");
    expect(audit("triangle", "Two-year failure-free survival HR 0.52." + next).status).toBe("mixed");
    expect(audit("triangle", "At 3 years, HR 0.52." + next).status).toBe("mixed");
  });

  it.each(["alpine", "caspian", "checkmate-141", "keynote-966", "rationale-306"])(
    "keeps both the historical and current HR for %s", id => {
      const rows = headlineFor(id).structuredHRs;
      expect(rows.map(r => r.status)).toEqual(["historical", "current"]);
      expect(rows[0].head).toBe(rows[1].head);
    },
  );

  it("reports both table cuts independently of the prose and an unknown HR as a mismatch", () => {
    const rows = [0.49, 0.52, 0.85].map(hr => ({ endpoint: "Overall survival", hr }));
    rows[1].endpoint = "Overall survival at 60 months median follow-up";
    const row = audit("adaura", "OS HR 0.49.", rows);
    expect(row.status).toBe("stale");
    expect(row.structuredHRs?.map(r => r.status)).toEqual(["historical", "current", "mismatch"]);
  });
});
