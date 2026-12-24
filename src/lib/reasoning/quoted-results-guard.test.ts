import { describe, expect, it } from "vitest";
import {
  PaperResultSchema,
  isQuotedDisplayOnlyResult,
  isReasoningEligibleResult,
  resultTrustOf,
  type PaperResult,
} from "../paper-result";
import { ArgumentGraph, type ArgumentData, type CitedResult } from "./argument";
import type { DecisionModel } from "./decision-schema";
import { compareOptions, gradeClaim } from "./reasoner";
import { challengeOf } from "./refutation";
import { evaluateTrialRules } from "./trial-eligibility";
import type { Rule } from "./criterion";
import { headlineFor } from "./trial-outcomes";

const CHECKED_HR: PaperResult = PaperResultSchema.parse({
  id: "pilot-checked-hr",
  kind: "relative-effect",
  trust: "checked",
  endpoint: "overall survival",
  population: "Asian subpopulation with newly diagnosed multiple myeloma",
  groupBasis: "assigned-treatment",
  cohort: "pilot-trial-itt",
  measure: "hazard-ratio",
  group: "Rd continuous",
  referenceGroup: "MPT",
  estimate: 0.68,
  confidenceInterval: { levelPercent: 95, lower: 0.48, upper: 0.96 },
  source: {
    section: "full-text",
    location: "Results",
    text: "Rd continuous improved overall survival versus MPT (HR 0.68, 95% CI 0.48 to 0.96).",
  },
});

const QUOTED_HR: PaperResult = PaperResultSchema.parse({
  id: "pilot-quoted-hr",
  kind: "relative-effect",
  trust: "quoted",
  endpoint: "overall survival",
  population: "Asian subpopulation with newly diagnosed multiple myeloma",
  groupBasis: "assigned-treatment",
  cohort: "pilot-trial-itt",
  supersedes: "pilot-checked-hr",
  measure: "hazard-ratio",
  group: "Rd continuous",
  referenceGroup: "MPT",
  estimate: 0.55,
  confidenceInterval: { levelPercent: 95, lower: 0.35, upper: 0.85 },
  source: {
    section: "full-text",
    location: "Results",
    text: "Quoted display-only extract: HR 0.55 (95% CI 0.35 to 0.85).",
  },
});

const LEGACY_HR: PaperResult = PaperResultSchema.parse({
  id: "pilot-legacy-hr",
  kind: "relative-effect",
  endpoint: "overall survival",
  population: "Legacy audited cohort",
  groupBasis: "assigned-treatment",
  measure: "hazard-ratio",
  group: "Drug A",
  referenceGroup: "Drug B",
  estimate: 0.72,
  confidenceInterval: { levelPercent: 95, lower: 0.54, upper: 0.96 },
  source: {
    section: "full-text",
    text: "Drug A improved OS vs Drug B (HR 0.72, 95% CI 0.54 to 0.96).",
  },
});

const BASE_DATA: ArgumentData = {
  cohorts: [
    {
      id: "pilot-trial-itt",
      trial: "pilot-trial",
      description: "PILOT-25 sample cohort",
    },
  ],
  bindings: [
    {
      result: "pilot-checked-hr",
      population: { cancer: "multiple-myeloma" },
      endpoint: "overall-survival",
      intervention: [{ kind: "drug", id: "lenalidomide" }],
      comparator: [{ kind: "drug", id: "melphalan" }],
    },
    {
      result: "pilot-quoted-hr",
      population: { cancer: "multiple-myeloma" },
      endpoint: "overall-survival",
      intervention: [{ kind: "drug", id: "lenalidomide" }],
      comparator: [{ kind: "drug", id: "melphalan" }],
    },
  ],
  claims: [
    {
      id: "claim-quoted-only",
      kind: "effect",
      statement: "Rd continuous improves overall survival (backed only by quoted result).",
      situation: { cancer: "multiple-myeloma" },
      outcome: { endpoint: "overall-survival" },
      intervention: [{ kind: "drug", id: "lenalidomide" }],
      comparator: [{ kind: "drug", id: "melphalan" }],
      evidence: [
        {
          result: "pilot-quoted-hr",
          direction: "supports",
          inference: "randomized-comparison",
          applicability: {},
        },
      ],
      premises: [],
      searches: [],
    },
    {
      id: "claim-checked",
      kind: "effect",
      statement: "Rd continuous improves overall survival (backed by checked result).",
      situation: { cancer: "multiple-myeloma" },
      outcome: { endpoint: "overall-survival" },
      intervention: [{ kind: "drug", id: "lenalidomide" }],
      comparator: [{ kind: "drug", id: "melphalan" }],
      evidence: [
        {
          result: "pilot-checked-hr",
          direction: "supports",
          inference: "randomized-comparison",
          applicability: {},
        },
      ],
      premises: [],
      searches: [],
    },
  ],
  defeaters: [],
  consumers: [],
  inputs: [],
};

const MODEL: DecisionModel = {
  id: "pilot-decision",
  title: "PILOT-25 quoted guard test model",
  situation: { cancer: "multiple-myeloma" },
  options: [
    {
      id: "opt-quoted",
      label: "Option backed only by quoted result",
      intervention: [{ kind: "drug", id: "lenalidomide" }],
      appliesTo: { cancer: "multiple-myeloma" },
      argumentsFor: [{ claim: "claim-quoted-only", summary: "OS benefit" }],
      argumentsAgainst: [],
      uncertainties: [],
      requiresPrior: [],
      conflictsWith: [],
    },
    {
      id: "opt-checked",
      label: "Option backed by checked result",
      intervention: [{ kind: "drug", id: "melphalan" }],
      appliesTo: { cancer: "multiple-myeloma" },
      argumentsFor: [{ claim: "claim-checked", summary: "OS benefit" }],
      argumentsAgainst: [],
      uncertainties: [],
      requiresPrior: [],
      conflictsWith: [],
    },
  ],
};

describe("quoted (display-only) PaperResult safety guards", () => {
  it("classifies trust tiers and defaults legacy rows without trust to checked", () => {
    expect(resultTrustOf(CHECKED_HR)).toBe("checked");
    expect(resultTrustOf(LEGACY_HR)).toBe("checked");
    expect(resultTrustOf(QUOTED_HR)).toBe("quoted");
    expect(isReasoningEligibleResult(CHECKED_HR)).toBe(true);
    expect(isReasoningEligibleResult(LEGACY_HR)).toBe(true);
    expect(isReasoningEligibleResult(QUOTED_HR)).toBe(false);
    expect(isQuotedDisplayOnlyResult(QUOTED_HR)).toBe(true);
    expect(isQuotedDisplayOnlyResult(CHECKED_HR)).toBe(false);
    expect(isReasoningEligibleResult({ trust: "inferred" })).toBe(false);
    expect(isReasoningEligibleResult({ trust: "rejected" })).toBe(false);
  });

  it("strips quoted, inferred, and rejected results from ArgumentGraph on construction", () => {
    const inferredHr = PaperResultSchema.parse({ ...QUOTED_HR, id: "pilot-inferred-hr", trust: "inferred" });
    const rejectedHr = PaperResultSchema.parse({ ...QUOTED_HR, id: "pilot-rejected-hr", trust: "rejected" });
    const rawResults = new Map<string, CitedResult>([
      ["pilot-checked-hr", { pmid: "28106903", result: CHECKED_HR }],
      ["pilot-quoted-hr", { pmid: "28106903", result: QUOTED_HR }],
      ["pilot-inferred-hr", { pmid: "28106903", result: inferredHr }],
      ["pilot-rejected-hr", { pmid: "28106903", result: rejectedHr }],
    ]);

    const g = new ArgumentGraph(BASE_DATA, rawResults);
    expect(g.results.has("pilot-checked-hr")).toBe(true);
    expect(g.results.has("pilot-quoted-hr")).toBe(false);
    expect(g.results.has("pilot-inferred-hr")).toBe(false);
    expect(g.results.has("pilot-rejected-hr")).toBe(false);
  });

  it("prevents quoted results from feeding evidence grades (even if mutated onto g.results)", () => {
    const g = new ArgumentGraph(
      BASE_DATA,
      new Map<string, CitedResult>([
        ["pilot-checked-hr", { pmid: "28106903", result: CHECKED_HR }],
        ["pilot-quoted-hr", { pmid: "28106903", result: QUOTED_HR }],
      ]),
    );

    expect(gradeClaim(g, "claim-checked").tier).not.toBe("untested");
    expect(gradeClaim(g, "claim-quoted-only").tier).toBe("untested");

    // Defense in depth: even if a caller manually injects a quoted result into g.results after construction,
    // computeGrade must still refuse to grade it, and any derived graph must re-filter and strip it.
    const gMutated = new ArgumentGraph(BASE_DATA, new Map());
    gMutated.results.set("pilot-quoted-hr", { pmid: "28106903", result: QUOTED_HR });
    expect(gradeClaim(gMutated, "claim-quoted-only").tier).toBe("untested");
    const gDerived = new ArgumentGraph(BASE_DATA, gMutated.results);
    expect(gDerived.results.has("pilot-quoted-hr")).toBe(false);
    // Clean eligible result maps are reused directly in O(1) without copying.
    const gReused = new ArgumentGraph(BASE_DATA, g.results);
    expect(gReused.results).toBe(g.results);
  });

  it("prevents quoted results from feeding clinical verdicts, refuters, or trial headlines", () => {
    const g = new ArgumentGraph(
      BASE_DATA,
      new Map<string, CitedResult>([
        ["pilot-checked-hr", { pmid: "28106903", result: CHECKED_HR }],
        ["pilot-quoted-hr", { pmid: "28106903", result: QUOTED_HR }],
      ]),
    );

    const cmp = compareOptions(g, MODEL, { cancer: "multiple-myeloma" });
    const quotedOpt = cmp.options.find(o => o.id === "opt-quoted")!;
    const checkedOpt = cmp.options.find(o => o.id === "opt-checked")!;
    expect(quotedOpt.for[0]?.tier).toBe("untested");
    expect(checkedOpt.for[0]?.tier).not.toBe("untested");
    expect(quotedOpt.verdict).not.toBe("supported");

    // Refutation: a quoted result never enters refuters
    const challenge = challengeOf(g, g.claims.get("claim-checked")!);
    expect(challenge?.refuters.some(r => r.result === "pilot-quoted-hr") ?? false).toBe(false);

    // Trial outcomes: quoted result cannot supersede checked cut or appear in cuts
    const corpus = {
      get: (id: string) => (id === "pilot-trial" ? { id: "pilot-trial", kind: "trial", name: "FIRST" } : undefined),
      kind: () => [{ id: "paper-28106903", pmid: "28106903", name: "FIRST Asian subpopulation", year: 2017 }],
    };
    const headline = headlineFor("pilot-trial", { g, corpus });
    expect(headline.cuts.map(c => c.resultId)).toEqual(["pilot-checked-hr"]);
    expect(headline.cuts.some(c => c.resultId === "pilot-quoted-hr")).toBe(false);
  });

  it("confirms quoted entry rules never constrain trial eligibility while checked rules do", () => {
    const baseRule: Rule = {
      id: "pmid-28106903-ecog",
      subject: { kind: "trial", id: "FIRST" },
      statedAs: "required",
      criterion: { atom: "number", quantity: "ecogScore", unit: "score", max: 2 },
      reach: { kind: "all" },
      source: {
        kind: "paper",
        ref: "PMID:28106903",
        path: "[p6]",
        quote: "ECOG performance status of 2 or less.",
        quoteSha256: "a".repeat(64),
      },
      trust: "quoted",
      lost: [],
    };
    const patient = { facts: { [JSON.stringify(["ecogScore", "score"])]: { min: 3, max: 3 } } };

    const quotedEval = evaluateTrialRules("FIRST", [baseRule], patient);
    expect(quotedEval.verdict).toBe("unknown");
    expect(quotedEval.caveats).toHaveLength(0);

    const checkedEval = evaluateTrialRules("FIRST", [{ ...baseRule, trust: "checked" }], patient);
    expect(checkedEval.verdict).toBe("not-met");
    expect(checkedEval.caveats).toHaveLength(1);
  });
});
