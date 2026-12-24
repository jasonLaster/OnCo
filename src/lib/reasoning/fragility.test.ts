import { describe, expect, it } from "vitest";
import type { PaperResult } from "@/lib/paper-result";
import { ArgumentGraph, type CitedResult } from "./argument";
import type { DecisionModel } from "./decision";
import { assessBranchFragility, assessOptionFragility, graphWithoutStudy, studyKeyForResult } from "./fragility";
import { compareOptions } from "./reasoner";

const SRC = {
  ref: "Test Trial (2025)",
  quote: "Hazard ratio 0.65 (95% CI 0.50 to 0.85).",
  quoteSha256: "a".repeat(64),
  verifiedAt: "2026-01-01",
};

function makeResult(id: string, cohort: string): CitedResult {
  const result: PaperResult = {
    id,
    kind: "hazard-ratio",
    measure: "hazard-ratio",
    endpoint: "Overall survival",
    endpointType: "primary",
    timeOrigin: "randomisation",
    population: "Metastatic disease",
    groupBasis: "randomized-arms",
    cohort,
    group: "Drug A",
    referenceGroup: "Control",
    estimate: 0.65,
    confidenceInterval: { lower: 0.5, upper: 0.85, level: 0.95 },
    source: SRC,
    trust: "checked",
    lost: [],
  } as unknown as PaperResult;
  return { pmid: "12345678", result };
}

function makeGraphAndModel(twoIndependentTrials: boolean) {
  const results = new Map<string, CitedResult>([
    ["res-trial-1", makeResult("res-trial-1", "coh-trial-1")],
    ...(twoIndependentTrials ? [["res-trial-2", makeResult("res-trial-2", "coh-trial-2")] as const] : []),
  ]);

  const g = new ArgumentGraph(
    {
      cohorts: [
        { id: "coh-trial-1", trial: "alpha-01", n: 540, description: "ALPHA-01 randomized phase 3 trial" },
        ...(twoIndependentTrials
          ? [{ id: "coh-trial-2", trial: "beta-02", n: 610, description: "BETA-02 randomized phase 3 trial" }]
          : []),
      ],
      bindings: [
        {
          result: "res-trial-1",
          population: { cancer: "breast-cancer" },
          endpoint: "overall-survival",
          intervention: ["drug-a"],
          comparator: ["control"],
        },
        ...(twoIndependentTrials
          ? [
              {
                result: "res-trial-2",
                population: { cancer: "breast-cancer" },
                endpoint: "overall-survival" as const,
                intervention: ["drug-a"],
                comparator: ["control"],
              },
            ]
          : []),
      ],
      claims: [
        {
          id: "claim-os-1",
          kind: "effect",
          situation: { cancer: "breast-cancer" },
          intervention: ["drug-a"],
          comparator: ["control"],
          statement: "Drug A improved overall survival compared with control in ALPHA-01.",
          premises: [],
          searches: [],
          evidence: [{ result: "res-trial-1", direction: "supports", inference: "randomized-comparison", applicability: {} }],
        },
        ...(twoIndependentTrials
          ? [
              {
                id: "claim-os-2",
                kind: "effect" as const,
                situation: { cancer: "breast-cancer" },
                intervention: ["drug-a"],
                comparator: ["control"],
                statement: "Drug A improved overall survival compared with control in BETA-02.",
                premises: [],
                searches: [],
                evidence: [
                  {
                    result: "res-trial-2",
                    direction: "supports" as const,
                    inference: "randomized-comparison" as const,
                    applicability: {},
                  },
                ],
              },
            ]
          : []),
      ],
      defeaters: [],
      consumers: [],
    },
    results,
  );

  const model: DecisionModel = {
    id: "test-decision",
    title: "Test decision",
    situation: { cancer: "breast-cancer" },
    options: [
      {
        id: "opt-drug-a",
        label: "Drug A",
        appliesTo: { cancer: "breast-cancer" },
        intervention: ["drug-a"],
        argumentsFor: [
          { claim: "claim-os-1", summary: "Improved overall survival in ALPHA-01 (HR 0.65)" },
          ...(twoIndependentTrials
            ? [{ claim: "claim-os-2", summary: "Confirmed overall survival benefit in BETA-02 (HR 0.65)" }]
            : []),
        ],
        argumentsAgainst: [],
        uncertainties: [],
        requiresPrior: [],
        conflictsWith: [],
      },
    ],
  };

  return { g, model };
}

describe("leave-one-study-out fragility engine", () => {
  it("flags a single-trial supported verdict as 'Rests on one study' and verifies verdict falls on rerun", () => {
    const { g, model } = makeGraphAndModel(false);
    const opt = model.options[0];
    const f = assessBranchFragility(g, model, opt, { cancer: "breast-cancer" });

    expect(f).not.toBeNull();
    expect(f!.kind).toBe("single-study");
    expect(f!.label).toBe("Rests on one study");
    expect(f!.studyCount).toBe(1);
    expect(f!.criticalStudies).toHaveLength(1);
    expect(f!.primaryStudy.studyId).toBe("alpha-01");
    expect(f!.primaryStudy.randomized).toBe(true);
    expect(f!.primaryStudy.sampleSize).toBe(540);
    expect(f!.primaryStudy.certainty).toBe("high");
    expect(f!.primaryStudy.verdictWithout).toBe("uncertain");
    expect(f!.whatWouldChange).toContain("ALPHA-01");
    expect(f!.whatWouldChange).toContain("uncertain");

    // Verify independent leave-one-out rerun agrees
    const stripped = graphWithoutStudy(g, "alpha-01");
    const rerun = compareOptions(stripped, model, { cancer: "breast-cancer" }).options.find(o => o.id === opt.id)!;
    expect(rerun.verdict).toBe("uncertain");
    expect(studyKeyForResult(g, "res-trial-1")).toBe("alpha-01");
  });

  it("identifies a 2-trial resilient verdict as 'Backed by 2 independent studies'", () => {
    const { g, model } = makeGraphAndModel(true);
    const opt = model.options[0];
    const f = assessOptionFragility(g, model, opt);

    expect(f).not.toBeNull();
    expect(f!.kind).toBe("multi-study");
    expect(f!.label).toBe("Backed by 2 independent studies");
    expect(f!.studyCount).toBe(2);
    expect(f!.criticalStudies).toHaveLength(0);
    expect(f!.studies.every(s => s.verdictWithout === "supported")).toBe(true);
  });
});
