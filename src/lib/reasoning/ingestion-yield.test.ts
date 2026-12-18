import { testMeasurement } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import type { PaperResult } from "@/lib/paper-result";
import { auditYield, impactOf, ingestionCandidates, topBackfill, type PaperMeta, type YieldInputs } from "./ingestion-yield";

/**
 * The extraction-yield audit, on small synthetic corpora, so each checklist item and each wiring step is pinned
 * independently of the real data. The last block runs it on the real corpus and holds the pilot papers to the lift
 * that docs/INGESTION-WORKFLOW.md reports.
 */

const r = (o: Record<string, unknown>) => o as unknown as PaperResult;
const SRC = { section: "abstract", text: "Median overall survival was 20 months (hazard ratio 0.7; 95% CI 0.5 to 0.9)." };
const hr = (o: Record<string, unknown> = {}) =>
  r({ kind: "relative-effect", measure: "hazard-ratio", endpoint: "Progression-free survival", value: 0.7, source: SRC, ...o });

const empty = (o: Partial<YieldInputs> = {}): YieldInputs => ({ paperResults: {}, papers: [], claims: [], bindings: [], defeaters: [], cohorts: [], ...o });
const trial = (pmid: string, o: Partial<PaperMeta> = {}): PaperMeta => ({ pmid, paperType: "rct", trials: ["t1"], registrations: ["NCT01234567"], ...o });
const only = (inputs: YieldInputs, pmid = "1") => auditYield(inputs).papers.find(p => p.pmid === pmid)!;
const item = (p: ReturnType<typeof only>, id: string) => p.items.find(i => i.id === id)!;

describe("extraction checklist", () => {
  it("scores a bare hazard ratio low: nothing but the number", () => {
    const p = only(empty({ paperResults: { "1": [hr()] }, papers: [trial("1")] }));
    expect(item(p, "primary-efficacy").score).toBeCloseTo(0.4);
    expect(item(p, "survival").score).toBe(0);
    expect(item(p, "safety").score).toBe(0);
    expect(p.score).toBeLessThan(35);
    expect(p.gaps.join(" ")).toMatch(/no overall survival result/);
  });

  it("credits an interval and a test on the primary efficacy result", () => {
    const rich = hr({ analysis: "primary", confidenceInterval: { lower: 0.5, upper: 0.9, levelPercent: 95 }, hypothesisTest: { pValue: 0.01 } });
    const p = only(empty({ paperResults: { "1": [rich] }, papers: [trial("1")] }));
    expect(item(p, "primary-efficacy").score).toBe(1);
  });

  it("scores a primary Bayesian decision and its uncertainty independently on the same result", () => {
    const credibleInterval = { lower: 12, upper: 44, levelPercent: 95 };
    const posteriorProbability = { statement: "Probability of a go decision", probability: 0.13 };
    const model = {
      kind: "model-estimated-proportion", analysis: "co-primary", endpoint: "Durable clinical benefit",
      groups: [{ group: "A", estimatedPercent: 25, credibleInterval }], posteriorProbability,
      source: { section: "full-text", text: "25% (12 - 44) | 0.13" },
    };
    const score = (changes: object) => item(only(empty({ paperResults: { "1": [r({ ...model, ...changes })] } })), "primary-efficacy");
    expect(score({})).toMatchObject({ score: 1, missing: [] });
    expect(score({ groups: [{ group: "A", estimatedPercent: 25 }] })).toMatchObject({
      score: 0.7, missing: ["primary result has no credible interval"],
    });
    for (const probability of [undefined, {}, { ...posteriorProbability, probability: 1.1 }, { ...posteriorProbability, statement: " " }]) {
      expect(score({ posteriorProbability: probability })).toMatchObject({
        score: 0.7, missing: ["primary result has no typed posterior probability"],
      });
    }
    expect(score({ groups: [], posteriorProbability: undefined }).score).toBe(0.4);
    expect(score({ analysis: "secondary" }).score).toBe(0.7);
    expect(score({ source: { text: " " } }).score).toBe(0.4);
    const partial = r({ ...model, id: "partial", posteriorProbability: undefined,
      groups: [{ group: "A", estimatedPercent: 25, credibleInterval: { lower: 12, upper: 44 } }] });
    const p = only(empty({ paperResults: { "1": [partial, r({ ...model, id: "model" })] } }));
    expect(item(p, "primary-efficacy")).toMatchObject({ picks: ["model"], score: 1 });
    expect(item(p, "typing").score).toBeCloseTo(0.5);
  });

  it("accepts a typed zero posterior probability on a primary relative effect", () => {
    const row = hr({ analysis: "primary", credibleInterval: { lower: 0.5, upper: 0.9, levelPercent: 95 },
      posteriorProbability: { statement: "Probability of harm", probability: 0 } });
    const p = only(empty({ paperResults: { "1": [row] } }));
    expect(item(p, "primary-efficacy")).toMatchObject({ score: 1, missing: [] });
  });

  it("credits quoted diagnostic intervals over a bare sample count without inventing a primary or a test", () => {
    const lost = r({ id: "lost", kind: "reported-percentage", endpoint: "Lost samples", source: SRC });
    const accuracy = r({ kind: "diagnostic-accuracy", measures: [
      { measure: "sensitivity", percent: 80, confidenceInterval: { lower: 70, upper: 90, levelPercent: 95 } },
      { measure: "specificity", percent: 90, confidenceIntervalProportion: { lower: 0.8, upper: 1 } },
    ], source: { section: "full-text", text: "Sensitivity 80% (95% CI 70–90), specificity 90% (CI 0.8–1)." } });
    const audit = (...rows: PaperResult[]) => only(empty({ paperResults: { "1": rows } }));
    const p = audit(lost, accuracy);
    expect(item(p, "primary-efficacy")).toMatchObject({ picks: ["#1"], score: 0.7,
      missing: ["primary result has no typed p-value or test", "no result is marked analysis: primary"] });
    expect(item(p, "typing")).toMatchObject({ applicable: true, score: 0.5 });
    expect(p.wiring).toBe(audit(lost).wiring);
    const diagnosticOnly = audit(accuracy);
    expect(item(diagnosticOnly, "primary-efficacy")).toMatchObject({ picks: ["#0"], score: 0.7 });
    expect(diagnosticOnly.wiring).toBe(0);
    const tested = hr({ id: "tested", hypothesisTest: { pValue: 0.1 } });
    expect(item(audit(accuracy, tested), "primary-efficacy").picks).toEqual(["tested"]);
    for (const analysis of ["primary", "co-primary"]) {
      const primary = hr({ id: "clinical", analysis });
      expect(item(audit(accuracy, primary), "primary-efficacy")).toMatchObject({ picks: ["clinical"], score: 0.4 });
    }
  });

  it("does not treat diagnostic ranges, point estimates or unquoted intervals as primary uncertainty", () => {
    const lost = r({ id: "lost", kind: "observed-proportion", endpoint: "Lost samples", source: SRC });
    const bare = r({ kind: "diagnostic-accuracy", measures: [
      { measure: "sensitivity", percent: 80 }, { measure: "specificity", percentRange: { lower: 70, upper: 90 } },
    ], source: SRC });
    const unquoted = r({ kind: "diagnostic-accuracy", measures: [
      { measure: "sensitivity", percent: 80, confidenceInterval: { lower: 70, upper: 90, levelPercent: 95 } },
    ], source: { section: "full-text", text: " " } });
    for (const row of [bare, unquoted]) {
      const p = only(empty({ paperResults: { "1": [row, lost] } }));
      expect(item(p, "primary-efficacy")).toMatchObject({ picks: ["lost"], score: 0.4 });
      expect(item(p, "typing").applicable).toBe(false);
    }
  });

  it("credits only confidence intervals among continuous summary spreads", () => {
    const audit = (spread: object) => only(empty({ paperResults: { "1": [r({
      kind: "continuous-summary", endpoint: "Level change", analysis: "primary", hypothesisTest: { pValue: 0.01 },
      groups: [{ group: "All", summary: { statistic: "model-estimate", value: 2, spread } }],
      source: { section: "full-text", text: "Level change | 2 (1–3) | P = 0.01" },
    })] } }));
    const ci = audit({ type: "confidence-interval", lower: 1, upper: 3 });
    expect(item(ci, "primary-efficacy")).toMatchObject({ score: 1, missing: [] });
    expect(item(ci, "typing").applicable).toBe(false); // Spreads cannot record levelPercent.
    for (const spread of [{ type: "sd", value: 1 }, { type: "iqr", lower: 1, upper: 3 }, { type: "range", lower: 1, upper: 3 }]) {
      expect(item(audit(spread), "primary-efficacy")).toMatchObject({
        score: 0.7, missing: ["primary result has no confidence interval"],
      });
    }
  });

  it("keeps a primary safety endpoint separate from a better-wired secondary survival analysis", () => {
    const toxicity = r({ id: "tox", kind: "observed-proportion", endpoint: "Grade 3 to 5 toxicity",
      endpointType: "safety", analysis: "primary", source: SRC });
    const os = hr({ id: "os", endpoint: "Overall survival", analysis: "secondary", hypothesisTest: { pValue: 0.1 },
      confidenceInterval: { lower: 0.5, upper: 1.1, levelPercent: 95 } });
    const p = only(empty({ paperResults: { "1": [os, toxicity] }, papers: [trial("1")],
      bindings: [{ result: "os" }], claims: [{ id: "k", evidence: [{ result: "os" }] }] }));
    expect(item(p, "primary-efficacy")).toMatchObject({ picks: ["tox"], score: 0.4 });
    expect(item(p, "survival").picks).toEqual(["os"]);
    expect(item(p, "safety").picks).toEqual(["tox"]);
  });

  it("requires an explicit primary designation before using safety as the primary endpoint", () => {
    const safety = { kind: "observed-proportion", endpoint: "Toxicity", endpointType: "safety", source: SRC };
    const audit = (analysis: string) => item(only(empty({ paperResults: { "1": [r({ ...safety, analysis })] } })), "primary-efficacy");
    expect(audit("secondary").picks).toEqual([]);
    expect(audit("co-primary").picks).toEqual(["#0"]);
  });

  it("caps the primary item when the result has no verbatim span", () => {
    const noSpan = hr({ analysis: "primary", confidenceInterval: { lower: 0.5, upper: 0.9, levelPercent: 95 }, hypothesisTest: { pValue: 0.01 }, source: { section: "abstract", text: " " } });
    const p = only(empty({ paperResults: { "1": [noSpan] }, papers: [trial("1")] }));
    expect(item(p, "primary-efficacy").score).toBeCloseTo(0.4);
    expect(item(p, "primary-efficacy").missing).toContain("no verbatim source span");
  });

  it("asks for overall survival, harms and subgroups only of a trial paper that reports efficacy", () => {
    const patientReported = r({ kind: "observed-proportion", endpoint: "Quality of life", endpointType: "patient-reported", source: SRC });
    const p = only(empty({ paperResults: { "1": [patientReported] }, papers: [trial("1")] }));
    for (const id of ["survival", "safety", "subgroup"]) expect(item(p, id).applicable).toBe(false);
    const cohortStudy = only(empty({ paperResults: { "1": [hr()] }, papers: [{ pmid: "1", paperType: "cohort-study" }] }));
    for (const id of ["survival", "safety", "subgroup"]) expect(item(cohortStudy, id).applicable).toBe(false);
  });

  it("scores survival and safety when the results are there", () => {
    const os = hr({ endpoint: "Overall survival", maturity: { final: true } });
    const ae = r({ kind: "observed-proportion", endpoint: "Grade 3 or higher adverse events", endpointType: "safety", source: SRC });
    const p = only(empty({ paperResults: { "1": [hr(), os, ae] }, papers: [trial("1")] }));
    expect(item(p, "survival").score).toBe(1);
    expect(item(p, "safety").score).toBe(1);
  });

  it("gives half credit for a stated effect modification and full credit for a tested interaction", () => {
    const stated = r({ kind: "effect-modification-claim", endpoint: "Progression-free survival", source: SRC });
    const tested = r({ kind: "interaction-test", endpoint: "Progression-free survival", source: SRC });
    const withStated = only(empty({ paperResults: { "1": [hr(), stated] }, papers: [trial("1")] }));
    const withTested = only(empty({ paperResults: { "1": [hr(), tested] }, papers: [trial("1")] }));
    expect(item(withStated, "subgroup").score).toBeCloseTo(0.6);
    expect(item(withTested, "subgroup").score).toBe(1);
  });

  it("types time origins only where a result is timed, and counts honest not-stated as missing", () => {
    const p = only(empty({ paperResults: { "1": [hr({ timeOrigin: "not-stated" }), hr({ timeOrigin: "randomization" })] }, papers: [trial("1")] }));
    expect(item(p, "typing").applicable).toBe(true);
    expect(item(p, "typing").score).toBeCloseTo(0.5);
  });
});

describe("supersession", () => {
  const older = trial("1", { studyRole: "primary-report", year: 2019 });
  const newer = trial("2", { studyRole: "updated-analysis", year: 2023 });
  const os = (extra: Record<string, unknown> = {}) => hr({ endpoint: "Overall survival", ...extra });

  it("is not owed by a trial's only paper", () => {
    const p = only(empty({ paperResults: { "1": [os()] }, papers: [older] }));
    expect(item(p, "supersession").applicable).toBe(false);
  });

  it("is owed when another cut reports the same endpoint family, and met by a supersedes edge", () => {
    const base = { papers: [older, newer] };
    const bare = empty({ ...base, paperResults: { "1": [os({ id: "a" })], "2": [os({ id: "b" })] } });
    expect(item(only(bare, "2"), "supersession")).toMatchObject({ applicable: true, score: 0 });
    const chained = empty({ ...base, paperResults: { "1": [os({ id: "a" })], "2": [os({ id: "b", supersedes: "a" })] } });
    expect(item(only(chained, "2"), "supersession").score).toBe(1);
    expect(item(only(chained, "1"), "supersession").score).toBe(1);
  });

  it("does not treat a PFS paper and a later OS paper as cuts of each other", () => {
    const pfs = hr({ id: "a", endpoint: "Progression-free survival" });
    const p = only(empty({ papers: [older, newer], paperResults: { "1": [pfs], "2": [os({ id: "b" })] } }));
    expect(item(p, "supersession").applicable).toBe(false);
  });
});

describe("wiring", () => {
  const rich = hr({ id: "hr-1", analysis: "primary", cohort: "c1", confidenceInterval: { lower: 0.5, upper: 0.9, levelPercent: 95 }, hypothesisTest: { pValue: 0.01 } });
  const inputs = (o: Partial<YieldInputs> = {}) => empty({ paperResults: { "1": [rich] }, papers: [trial("1")], cohorts: [{ id: "c1", n: 100, trial: "t1" }], ...o });

  it("lifts the score as a result gains an id, a binding and a citation", () => {
    const unbound = only(inputs());
    const bound = only(inputs({ bindings: [{ result: "hr-1" }] }));
    const cited = only(inputs({ bindings: [{ result: "hr-1" }], claims: [{ id: "k", evidence: [{ result: "hr-1" }] }] }));
    expect(unbound.wiring).toBeCloseTo(33.3, 0);
    expect(bound.wiring).toBeCloseTo(66.7, 0);
    expect(cited.wiring).toBe(100);
    expect(cited.score).toBeGreaterThan(bound.score);
    expect(bound.score).toBeGreaterThan(unbound.score);
  });

  it("counts a result with no id as unciteable debt", () => {
    const report = auditYield(inputs({ paperResults: { "1": [hr(), rich] } }));
    expect(report.debt.noId).toBe(1);
    expect(report.debt.idNotBound).toBe(1);
    const wired = auditYield(inputs({ bindings: [{ result: "hr-1" }] }));
    expect(wired.debt).toMatchObject({ idNotBound: 0, boundNotCited: 1 });
  });

  it("credits a defeater aimed at a claim that cites the result", () => {
    const base = inputs({ bindings: [{ result: "hr-1" }], claims: [{ id: "k", evidence: [{ result: "hr-1" }] }] });
    expect(item(only(base), "defeaters").score).toBe(0);
    const defeated = { ...base, defeaters: [{ target: { claim: "k" } }] };
    expect(item(only(defeated), "defeaters").score).toBe(1);
  });
});

describe("ranking", () => {
  it("appends unique observational and real-world papers after trials, excluding full text and reviews", () => {
    const inputs = empty({
      paperResults: { "1": [hr()], "3": [hr()], "4": [hr({ source: { ...SRC, section: "full-text" } })] },
      papers: [trial("1"), trial("2"), { pmid: "3", paperType: "observational" },
        { pmid: "4", paperType: "real-world" }, { pmid: "5", paperType: "review" },
        { pmid: "6", paperType: "real-world", degree: 20 }, { pmid: "6", paperType: "observational" }],
    });
    const report = auditYield(inputs);
    expect(report.unextractedTrialPapers.map(p => p.pmid)).toEqual(["2"]);
    expect(ingestionCandidates(inputs, report)).toEqual([
      { pmid: "1", queue: "backfill" }, { pmid: "2", queue: "unextracted" },
      { pmid: "6", queue: "observational" }, { pmid: "3", queue: "observational" },
    ]);
  });

  it("puts a well-linked, thin trial report ahead of a thin, unlinked one", () => {
    const report = auditYield(empty({
      paperResults: { "1": [hr()], "2": [hr()] },
      papers: [trial("1", { degree: 40 }), trial("2", { degree: 0, trials: [] })],
    }));
    const top = topBackfill(report, 2);
    expect(top.map(p => p.pmid)).toEqual(["1", "2"]);
    expect(top[0].backfillValue).toBeGreaterThan(top[1].backfillValue);
  });

  it("lists trial papers with no extracted result at all", () => {
    const report = auditYield(empty({ paperResults: { "1": [hr()] }, papers: [trial("1"), trial("9")] }));
    expect(report.unextractedTrialPapers.map(p => p.pmid)).toEqual(["9"]);
  });

  it("weighs impact by inbound links, trial reports, primary reports and citing claims", () => {
    expect(impactOf(undefined, 0)).toBe(0);
    expect(impactOf(trial("1", { degree: 5, studyRole: "primary-report" }), 2)).toBe(5 + 25 + 10 + 6);
  });
});

describe("the real corpus", () => {
  it("holds the papers of the December 2026 ingestion pilot to the yield their backfill reached", async () => {
    const { corpusYieldReport } = await import("./ingestion-corpus");
    const record = testMeasurement("ingestion-audit", "Pilot papers");
    const report = corpusYieldReport();
    const floors: Record<string, number> = {
      "38422473": 80, // ASCENT final analysis, ingested new
      "37966841": 80, // KEYNOTE-522 Asia subgroup, ingested new
      "33278935": 70, // KEYNOTE-355, backfilled from 45
      "30335131": 60, // GeparSixto, backfilled from 13
      "32053137": 60, // I-SPY2 pembrolizumab, backfilled from 12
    };
    const papers = Object.entries(floors).map(([pmid, floor]) => {
      const paper = report.papers.find(p => p.pmid === pmid);
      return { ...paper, pmid, floor, passed: !!paper && paper.score >= floor && paper.boundCount > 0 && paper.citedInClaimsCount > 0 };
    });
    record({ pilot: papers }, papers.every(p => p.passed));
    for (const [pmid, floor] of Object.entries(floors)) {
      const p = report.papers.find(x => x.pmid === pmid);
      expect(p, `PMID ${pmid} has extracted results`).toBeDefined();
      expect(p!.score, `PMID ${pmid}`).toBeGreaterThanOrEqual(floor);
      expect(p!.boundCount).toBeGreaterThan(0);
      expect(p!.citedInClaimsCount).toBeGreaterThan(0);
    }
  }, 120_000);
});
