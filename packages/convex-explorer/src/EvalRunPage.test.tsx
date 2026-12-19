import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RunArmResponseCard, RunCaseInspector, type InspectedCaseDetail } from "./EvalRunPage";
import { graphLinksForCase } from "./evalGraphLinks";
import { MarkdownResponse } from "./MarkdownResponse";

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
      result: "### Summary\n\n- **First** line citing `PMID: 38705160`\n- Second line citing NCT02858258",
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
      evidence: { history: [1], link: [3], limit: [4] },
      telemetry: {
        toolCalls: 35,
        emptyLookups: 2,
        graphCalls: 20,
        graphReads: 11,
        durationMs: 42000,
        toolNames: ["search_claims", "get_claim"],
        toolSteps: [
          { index: 1, tool: "search_claims", readIds: [], resultBytes: 820 },
          { index: 2, tool: "get_claim", readIds: ["38705160", "42134356"], resultBytes: 3400 },
        ],
        readIds: ["38705160", "42134356"],
      },
    },
    {
      arm: "guided-graph",
      model: "neon-medium",
      modelIds: ["gemini-4-neon-medium"],
      isError: false,
      result:
        "### Clinical Takeaway\n\n**TRIANGLE** tested superiority rather than non-inferiority (PMID 42134356).\n\n| Trial | Signal |\n| --- | --- |\n| ECHO | Placebo crossover |\n| SHINE | Excess pneumonia |",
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
      evidence: { history: [1], link: [3], impact: [7, 8], next: [8], limit: [3] },
      telemetry: {
        toolCalls: 32,
        emptyLookups: 2,
        graphCalls: 23,
        graphReads: 13,
        durationMs: 39000,
        toolNames: ["search_claims", "get_supersession", "get_claim", "evaluate_decision"],
        toolSteps: [
          { index: 1, tool: "search_claims", readIds: [], target: { query: "TRIANGLE" }, resultBytes: 1200 },
          { index: 2, tool: "get_supersession", readIds: ["38705160", "42134356"], resultBytes: 2400 },
          { index: 3, tool: "get_claim", readIds: ["40311141"], target: { claimId: "iml-echo-pfs" }, resultBytes: 3100 },
          { index: 4, tool: "evaluate_decision", readIds: [], target: { modelId: "mantle-cell-lymphoma-decision" }, resultBytes: 1800 },
        ],
        readIds: ["38705160", "42134356", "40311141"],
      },
    },
  ],
};

describe("EvalRunPage inspector, tool trace, and Markdown formatting", () => {
  it("renders formatted Markdown responses, tables, Explorer ref links, and rich tool traces", () => {
    const graphLinks = graphLinksForCase("mcl-transplant");
    const out = html(<RunCaseInspector caseDetail={sampleCase} loading={false} graphLinks={graphLinks} />);
    expect(out).toContain("Exact prompt sent to the model");
    expect(out).toContain("Compare 2 arms side by side");
    expect(out).toContain("How it was graded");
    expect(out).toContain("<table class=\"ev-md-table\"");
    expect(out).toContain("<strong>TRIANGLE</strong>");
    expect(out).toContain('href="/catalog?q=42134356"');
    // Structured tool trace with Explorer decision & claim links
    expect(out).toContain("Explorer decisions, claims &amp; studies touched by this answer");
    expect(out).toContain('href="/slices/indolent-mantle-lymphoma?kind=decision-model&amp;decision=mantle-cell-lymphoma-decision"');
    expect(out).toContain('href="/claims?claimId=iml-echo-pfs"');
    expect(out).toContain('href="/claims?q=42134356"');
    expect(out).toContain("get_supersession");
    expect(out).toContain("Formatted");
    expect(out).toContain("Raw lines");
  });

  it("renders missed checks and step-level Explorer links on archived runs without target args", () => {
    const graphLinks = graphLinksForCase("mcl-transplant");
    const out = html(<RunArmResponseCard armData={sampleCase.arms[0]!} graphLinks={graphLinks} />);
    expect(out).toContain("OnCo graph");
    expect(out).toContain("MISS");
    expect(out).toContain("Missed checks:</strong> impact, next");
    expect(out).toContain('href="/catalog?q=38705160"');
    expect(out).toContain('href="/claims?q=38705160"');
    expect(out).toContain("PMID 38705160");
    expect(out).toContain("NCT02858258");
  });

  it("highlights cited Markdown lines and pretty-prints JSON answers", () => {
    const md = html(
      <MarkdownResponse
        content={"### Heading\n\n- First bullet\n- Second bullet"}
        highlightedLines={new Set([3])}
        ariaLabel="test"
      />,
    );
    expect(md).toContain('class=" is-cited"');
    expect(md).toContain("L3");

    const json = html(
      <MarkdownResponse
        content={'{"policy":"defer","value":0.42}'}
        highlightedLines={new Set()}
        ariaLabel="json"
      />,
    );
    expect(json).toContain("<pre class=\"ev-md-code\"");
    expect(json).toContain("&quot;policy&quot;: &quot;defer&quot;");
  });
});
