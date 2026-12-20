import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { caseUrl, citedLines, dev, holdout, plans, resolveLegacyEvalRedirect, runUrl, targetHref, totals, type Scenario } from "./model";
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
    expect(totals(sample, "bare")).toBe("0/1");

    expect(totals(sample, "unscored")).toBe("—");
  });
  it("shows only the skill-enabled graph score and keeps an overall miss even when reasoning passes", () => {
    const paired = [
      {
        ...cases[0]!,
        arms: [
          ...cases[0]!.arms,
          { arm: "guided-graph", overallPass: false, answerPass: true, hasResult: true, hasEvidence: true },
        ],
      },
    ];
    const html = renderToStaticMarkup(<Matrix cases={paired} path="/evals" />);
    expect(html).toContain("Graph · Miss");
    expect(html).toContain("arm=guided-graph");
    expect(html).not.toMatch(/arm=full-graph|Reasoning|Sources|Unguided/);
  });
  it("numbers evidence the same way as chart-grader", () => {
    expect(citedLines(" \r\n # Header\n\n  Highlight \n", [2, 4])).toEqual([{ n: 2, text: "Highlight" }]);
  });
  it("distinguishes exact targets from searches and routes entities/PMIDs to /entities", () => {
    expect(targetHref({ claimId: "a&b", sliceId: "s" })).toBe("/claims?claimId=a%26b&sliceId=s");
    expect(targetHref({ sliceId: "s", modelId: "x" })).toBe("/decisions/s?decision=x");
    expect(targetHref({ pmid: "39282906" })).toBe("/entities/papers/39282906");
    expect(targetHref({ entityId: "keynote-522" })).toBe("/entities/id/keynote-522");
    expect(targetHref({ query: "tnbc" })).toBe("/entities?q=tnbc");
    expect(targetHref(undefined)).toBeUndefined();
  });
  it("normalizes legacy /evals query params, /evals/runs/:key, /evals/reports, and /review/* to canonical /evals URLs", () => {
    expect(runUrl(holdout)).toBe(`/evals/${holdout}`);
    expect(
      resolveLegacyEvalRedirect(
        `https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&run=${holdout}`,
      ),
    ).toBe(`/evals/${holdout}`);
    expect(
      resolveLegacyEvalRedirect(
        `https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&run=${holdout}&case=mcl-transplant&arm=guided-graph`,
      ),
    ).toBe(`/evals/${holdout}?case=mcl-transplant&arm=guided-graph`);
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?view=history")).toBe("/evals/runs");
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=colon-duration")).toBe(
      `/evals/${dev}?case=colon-duration`,
    );
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?suite=agent-ablation&set=plans")).toBe(`/evals/${plans}`);
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?suite=agent-ablation&set=holdout")).toBe("/evals");
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/runs/${holdout}`)).toBe(`/evals/${holdout}`);
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals/reports/report-1")).toBe("/evals");
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/review?case=q&arm=bare")).toBe("/evals?case=q&arm=bare");
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/review/runs")).toBe("/evals/runs");
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/review/${holdout}`)).toBe(`/evals/${holdout}`);
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals")).toBeNull();
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?case=mcl-transplant")).toBeNull();
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals/runs")).toBeNull();
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/${holdout}`)).toBeNull();
  });
  it("links each question and each answer independently", () => {
    const html = renderToStaticMarkup(<Matrix cases={cases} path="/evals" />);
    expect(html).toContain('href="/evals?case=q"');
    expect(html).toContain('href="/evals?case=q&amp;arm=bare"');
    expect(caseUrl("/evals", "q 1", "bare", "paper-rag")).toBe(
      "/evals?case=q+1&arm=bare&compare=paper-rag",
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
      <Reader cases={cases} item={item} path="/evals" q={new URLSearchParams()} change={() => {}} />,
    );
    expect(html).toContain("<strong>Strong</strong>");
    expect(html).not.toMatch(/<script|<img/);
  });
  it("formats only credited lines with their original numbers and table headers", () => {
    const result = [
      "## Review",
      "",
      "- **Finding** with *limits* and `code`",
      "| Trial | Detail |",
      "|---|---|",
      "| Not cited | Other |",
      "| **Study**<br>update | [Source](https://example.org) |",
      "![remote](https://example.org/image) <script>bad()</script>",
    ].join("\n");
    const item = {
      ...cases[0]!,
      arms: [
        {
          arm: "bare",
          modelIds: [],
          isError: false,
          telemetry: { toolNames: [], readIds: [] },
          result,
          grade: {
            missingCaveats: ["next"],
            traps: [],
            missingFigures: [],
            missingReferences: [],
            invalidCitations: [],
          },
          evidence: { history: [1, 2, 6, 7], next: [] },
        },
      ],
    };
    const html = renderToStaticMarkup(
      <Reader
        cases={cases}
        item={item}
        path="/evals"
        q={new URLSearchParams("view=Grading")}
        change={() => {}}
      />,
    );
    expect(html).toContain("<h2>Review</h2>");
    expect(html).toContain("<li><strong>Finding</strong> with <em>limits</em> and <code>code</code></li>");
    expect(html).toContain("<b>L6</b>");
    expect(html).toContain("<th>Trial</th>");
    expect(html).toContain("<td><strong>Study</strong> update</td>");
    expect(html).toContain('href="https://example.org"');
    expect(html).toContain("No lines credited by the judge.");
    expect(html).not.toMatch(/<script|<img|Not cited|<b>L5<\/b>/);
  });
});

it("shows ranked search results, filters and only successful later opens in this arm", () => {
  const tool = "search_claims";
  const matches = [
    { id: "a&b", kind: "effect", statement: "Test statement" },
    { id: "m", kind: "model", statement: "Test model" },
  ];
  const toolSteps = [
    { tool: "get_claim", target: { claimId: "a&b" } },
    { tool, target: { query: "my query", drug: "my drug", limit: 2 }, matches, replayed: true },
    { tool: "get_claim", target: { claimId: "a&b" }, found: false },
    { tool: "get_claim", target: { claimId: "a&b" }, found: true },
    { tool, target: { kind: "model" }, matches: [] },
    { tool },
  ].map((s, i) => ({ ...s, index: i + 1, readIds: [] }));
  const item = {
    ...cases[0]!,
    arms: [
      {
        arm: "full-graph",
        modelIds: [],
        isError: false,
        result: "",
        telemetry: { toolNames: [], readIds: [], toolSteps },
      },
    ],
  };
  const html = renderToStaticMarkup(
    <Reader
      cases={cases}
      item={item}
      path="/evals"
      q={new URLSearchParams("view=Tools")}
      change={() => {}}
    />,
  );
  for (const text of [
    "my query",
    "my drug",
    "Limit · 2",
    "2 matches",
    "Test statement",
    "Replayed",
    "Opened at step 4",
    "No matches",
    "Results unavailable",
    "/claims?claimId=a%26b",
  ])
    expect(html).toContain(text);
  expect(html).not.toMatch(/Opened at step [13]|claimId=m|catalog\?q=my|entities\?q=my/);
});

it("routes reference set PMIDs and readIds to /entities instead of Classic /catalog", () => {
  const item = {
    ...cases[0]!,
    arms: [
      {
        arm: "entities",
        modelIds: [],
        isError: false,
        result: "Summary",
        telemetry: {
          toolNames: ["get_paper_results"],
          readIds: ["39282906", "keynote-522"],
          toolSteps: [
            {
              index: 1,
              tool: "get_paper_results",
              target: { pmid: "39282906" },
              readIds: ["39282906", "keynote-522"],
            },
          ],
        },
        grade: {
          missingCaveats: [],
          traps: [],
          missingFigures: [],
          missingReferences: [],
          invalidCitations: [],
        },
      },
    ],
  };
  const gradingHtml = renderToStaticMarkup(
    <Reader
      cases={cases}
      item={item}
      input={{ id: "q", title: "Question?", group: "Test", records: ["PMID 39282906", "keynote-522"] }}
      path="/evals"
      q={new URLSearchParams("view=Grading")}
      change={() => {}}
    />,
  );
  expect(gradingHtml).toContain('href="/entities/papers/39282906"');
  expect(gradingHtml).toContain('href="/entities/id/keynote-522"');
  expect(gradingHtml).not.toContain("/catalog?q=");

  const toolsHtml = renderToStaticMarkup(
    <Reader
      cases={cases}
      item={item}
      path="/evals"
      q={new URLSearchParams("view=Tools")}
      change={() => {}}
    />,
  );
  expect(toolsHtml).toContain('href="/entities/papers/39282906"');
  expect(toolsHtml).toContain('href="/entities/id/keynote-522"');
  expect(toolsHtml).not.toContain("/catalog?q=");
});

it("links draft decisions to the session and public premises to Explorer", () => {
  const toolSteps = [
    {
      tool: "create_claim",
      draft: { id: "draft-inference", statement: "Inference", limitation: "Unknown", premises: ["source"] },
    },
    {
      tool: "create_decision",
      draft: {
        id: "draft-model",
        title: "Choice",
        patientQuestions: [{ ask: "Team", question: "What remains unknown?", impact: "Could change the plan" }],
        options: [{ label: "Consider", supports: ["draft-inference"], opposes: ["other"] }],
      },
    },
    { tool: "get_claim", target: { id: "draft-inference" }, draftRead: true },
  ].map((s, i) => ({ ...s, index: i + 1, readIds: [] }));
  const item = {
    ...cases[0]!,
    arms: [
      {
        arm: "full-graph",
        modelIds: [],
        isError: false,
        result: "",
        telemetry: { toolNames: [], readIds: [], toolSteps },
      },
    ],
  };
  const html = renderToStaticMarkup(
    <Reader
      cases={cases}
      item={item}
      path="/evals"
      q={new URLSearchParams("view=Tools")}
      change={() => {}}
    />,
  );
  expect(html).toContain("draft-inference · step 1");
  expect(html).toContain("/claims?claimId=source");
  expect(html).toContain("Session draft · Unreviewed");
  expect(html).toContain("Open patient questions (1)");
  expect(html).toContain("Ask · Team");
  expect(html).toContain("What remains unknown?");
  expect(html).toContain("Could change the plan");
  expect(html).not.toContain("claimId=draft-");
});

it("distinguishes graph access and private drafts on one-question receipts", () => {
  const paired = [{...cases[0]!,category:"One question",arms:["entities","full-graph","read-graph"].map(arm=>({...cases[0]!.arms[0]!,arm}))}];
  const html = renderToStaticMarkup(<Matrix cases={paired} path="/evals" graphSkill />);
  expect(html).toContain("How one question is graded");
  expect(html).toContain("Graph · Miss");
  expect(html).toContain("Drafts · Miss");
  expect(html).not.toContain("Unguided");
});
