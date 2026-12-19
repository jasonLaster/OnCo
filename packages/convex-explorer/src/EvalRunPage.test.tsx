import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RunArmResponseCard, RunCaseInspector, type InspectedCaseDetail } from "./EvalRunPage";

const sampleCase: InspectedCaseDetail = {
  id: "mcl-transplant",
  title: "Does skipping a stem cell transplant have the same proof?",
  category: "Evidence chart",
  question: "I'm 61 and still working as a carpenter.\n\nSynthetic patient chart\nDiagnosis: MCL.",
  arms: [
    {
      arm: "full-graph",
      model: "neon-medium",
      modelIds: ["gemini-4-neon-medium"],
      isError: false,
      result: "First line of graph answer\nSecond line of graph answer",
      grade: {
        overallPass: false,
        answerPass: false,
        citationPass: true,
        missingCaveats: ["impact", "next"],
        missingFigures: [],
        traps: [],
        missingReferences: [],
        invalidCitations: [],
      },
      evidence: { history: [1], link: [2], limit: [2] },
      telemetry: {
        toolCalls: 35,
        emptyLookups: 2,
        graphCalls: 20,
        graphReads: 11,
        durationMs: 42000,
        toolNames: ["search_claims", "get_claim"],
        readIds: ["38705160", "42134356"],
      },
    },
    {
      arm: "guided-graph",
      model: "neon-medium",
      modelIds: ["gemini-4-neon-medium"],
      isError: false,
      result: "TRIANGLE tested superiority rather than non-inferiority.\nECHO had placebo crossover.\nSHINE had excess pneumonia.",
      grade: {
        overallPass: true,
        answerPass: true,
        citationPass: true,
        missingCaveats: [],
        missingFigures: [],
        traps: [],
        missingReferences: [],
        invalidCitations: [],
      },
      evidence: { history: [1], link: [1, 2], impact: [2, 3], next: [3], limit: [1] },
      telemetry: {
        toolCalls: 32,
        emptyLookups: 2,
        graphCalls: 23,
        graphReads: 13,
        durationMs: 39000,
        toolNames: ["search_claims", "get_supersession", "get_claim"],
        readIds: ["38705160", "42134356", "40311141", "35657079"],
      },
    },
  ],
};

describe("EvalRunPage inspector", () => {
  it("renders the exact verbatim prompt, arm switcher, compare toggle, and default guided-graph output", () => {
    const out = html(<RunCaseInspector caseDetail={sampleCase} loading={false} />);
    expect(out).toContain("Exact prompt sent to the model");
    expect(out).toContain("still working as a carpenter");
    expect(out).toContain("Compare 2 arms side by side");
    expect(out).toContain("How it was graded");
    expect(out).toContain("TRIANGLE tested superiority rather than non-inferiority.");
    expect(out).toContain("L1,2");
    expect(out).toContain("Tool trace (3 calls");
    expect(out).toContain("get_supersession");
  });

  it("renders missed checks and tool trace on a failing arm", () => {
    const out = html(<RunArmResponseCard armData={sampleCase.arms[0]!} />);
    expect(out).toContain("OnCo graph");
    expect(out).toContain("MISS");
    expect(out).toContain("Missed checks:</strong> impact, next");
    expect(out).toContain("First line of graph answer");
    expect(out).toContain("38705160, 42134356");
  });
});
