import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { caseUrl, citedLines, targetHref, totals, type Scenario } from "./model";
import { Matrix } from "./Report";
import { Reader } from "./Reader";
const cases: Scenario[] = [
  {
    id: "q",
    title: "Question?",
    category: "Test",
    question: "Hi",
    arms: [
      {
        arm: "bare",
        hasEvidence: false,
        hasResult: true,
        answerPass: true,
        overallPass: false,
        citationPass: false,
      },
      { arm: "full-graph", hasEvidence: false, hasResult: true, overallPass: true },
    ],
  },
];
describe("Evaluation reader", () => {
  it("keeps partial runs out of denominators and distinguishes grades", () => {
    const sample = [...cases, { ...cases[0]!, id: "p", arms: [] }];
    expect(totals(sample, "bare", "overallPass")).toBe("0/1");
    expect(totals(sample, "bare", "answerPass")).toBe("1/1");
    expect(totals(sample, "full-graph", "answerPass")).toBe("—");
  });
  it("numbers evidence the same way as chart-grader", () => {
    expect(citedLines(" \r\n # Header\n\n  Highlight \n", [2, 4])).toEqual([{ n: 2, text: "Highlight" }]);
  });
  it("distinguishes exact targets from searches", () => {
    expect(targetHref({ claimId: "a&b", sliceId: "s" })).toBe("/claims?claimId=a%26b&sliceId=s");
    expect(targetHref({ sliceId: "s", modelId: "x" })).toBe("/slices/s?kind=decision-model&decision=x");
    expect(targetHref(undefined)).toBeUndefined();
  });
  it("links each question and each answer independently", () => {
    const html = renderToStaticMarkup(<Matrix cases={cases} path="/review" />);
    expect(html).toContain('href="/review?case=q"');
    expect(html).toContain('href="/review?case=q&amp;arm=bare"');
    expect(caseUrl("/review", "q 1", "bare", "paper-rag")).toBe(
      "/review?case=q+1&arm=bare&compare=paper-rag",
    );
  });
  it("renders archived Markdown without remote images or injected markup", () => {
    const item = {
      ...cases[0]!,
      arms: [
        {
          arm: "bare",
          modelIds: [],
          isError: false,
          telemetry: { toolNames: [], readIds: [] },
          result: "**Strong** ![remote](https://example.com/x) <script>bad()</script>",
        },
      ],
    };
    const html = renderToStaticMarkup(
      <Reader cases={cases} item={item} path="/review" q={new URLSearchParams()} change={() => {}} />,
    );
    expect(html).toContain("<strong>Strong</strong>");
    expect(html).not.toMatch(/<script|<img/);
  });
});
