import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  DEFAULT_RUN_FILTER,
  REPORT_01_SLUG,
  REPORT_02_SLUG,
  REPORT_03_SLUG,
  REPORT_04_SLUG,
  caseUrl,
  citedLines,
  classifyRun,
  dev,
  formatSuiteMetric,
  groupOtherSuites,
  holdout,
  oneQuestionEvidenceRun,
  parseRunFilter,
  plans,
  reportUrl,
  resolveLegacyEvalRedirect,
  runArmSummary,
  runUrl,
  targetHref,
  totals,
  type Scenario,
} from "./model";
import {
  Matrix,
  ReportsIndex,
  Story,
  findEditorialReport,
  findEditorialReportByRunKey,
} from "./Report";
import { Reader } from "./Reader";
import { RunJudgeSummaryCard } from "./JudgeSummary";
import { buildCaseJudgeSummary, buildRunJudgeSummary } from "./summary";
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
  it("normalizes legacy /evals query params, /evals/runs/:key, legacy report aliases, and /review/* to canonical /evals URLs", () => {
    expect(runUrl(holdout)).toBe(`/evals/${holdout}`);
    expect(reportUrl(REPORT_01_SLUG)).toBe(`/evals/reports/${REPORT_01_SLUG}`);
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
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?suite=agent-ablation&set=holdout")).toBe(
      `/evals/reports/${REPORT_01_SLUG}`,
    );
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/runs/${holdout}`)).toBe(`/evals/${holdout}`);
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals/reports/report-1")).toBe(
      `/evals/reports/${REPORT_01_SLUG}`,
    );
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/review?case=q&arm=bare")).toBe(
      `/evals/reports/${REPORT_01_SLUG}?case=q&arm=bare`,
    );
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/review")).toBe("/evals");
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/review/runs")).toBe("/evals/runs");
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/review/${holdout}`)).toBe(`/evals/${holdout}`);
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals?case=mcl-transplant")).toBe(
      `/evals/reports/${REPORT_01_SLUG}?case=mcl-transplant`,
    );
    // Canonical paths do not redirect
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals")).toBeNull();
    expect(resolveLegacyEvalRedirect("https://onco.jlast.io/evals/reports")).toBeNull();
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/reports/${REPORT_01_SLUG}`)).toBeNull();
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/reports/${REPORT_02_SLUG}`)).toBeNull();
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/reports/${REPORT_03_SLUG}`)).toBeNull();
    expect(resolveLegacyEvalRedirect(`https://onco.jlast.io/evals/reports/${REPORT_04_SLUG}`)).toBeNull();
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

it("shows paper search match counts and the papers opened later in this arm", () => {
  const tool = "search_papers";
  const first = { pmid: "111", title: "First paper", year: 2021 };
  const matches = [first, { pmid: "222", title: "Second paper" }];
  const toolSteps = [
    { tool, target: { query: "paper query" }, matches, replayed: true },
    { tool: "read_paper", target: { pmid: "111" }, found: true },
    { tool, target: { query: "one" }, matches: [first] },
    { tool, target: { query: "none" }, matches: [] },
    { tool, target: { query: "bare" } },
  ].map((s, i) => ({ ...s, index: i + 1, readIds: [] }));
  const item = {
    ...cases[0]!,
    arms: [{ arm: "paper-rag", modelIds: [], isError: false, result: "",
      telemetry: { toolNames: [], readIds: [], toolSteps } }],
  };
  const html = renderToStaticMarkup(
    <Reader cases={cases} item={item} path="/evals" q={new URLSearchParams("view=Tools")} change={() => {}} />,
  );
  for (const text of ["paper query", "2 matches", "1 opened later", "First paper", "Second paper",
    "Paper · 2021", "Opened at step 2", "1 match", "No matches", "Results unavailable", "Replayed"])
    expect(html).toContain(text);
  expect(html).not.toMatch(/Opened at step [13-5]/);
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

it("renders the editorial Reports index linking to each published report and the runs archive", () => {
  const html = renderToStaticMarkup(<ReportsIndex />);
  expect(html).toContain("Evaluation reports");
  expect(html).toContain(`href="/evals/reports/${REPORT_01_SLUG}"`);
  expect(html).toContain(`href="/evals/reports/${REPORT_02_SLUG}"`);
  expect(html).toContain(`href="/evals/reports/${REPORT_03_SLUG}"`);
  expect(html).toContain(`href="/evals/reports/${REPORT_04_SLUG}"`);
  expect(html).toContain("Does the graph change the answer?");
  expect(html).toContain("Why did all four arms look close on blind-selection v3?");
  expect(html).toContain('href="/evals/runs"');
  expect(findEditorialReport(REPORT_04_SLUG)?.runKey).toBe(oneQuestionEvidenceRun);
  expect(findEditorialReportByRunKey(oneQuestionEvidenceRun)?.slug).toBe(REPORT_04_SLUG);
  const storyHtml = renderToStaticMarkup(<Story report={findEditorialReport(REPORT_04_SLUG)!} />);
  expect(storyHtml).toContain("21/37 (56.8%)");
  expect(storyHtml).toContain("ask-lymphoma-1");
  expect(storyHtml).toContain("ask-ovary-2");
  expect(storyHtml).toContain(oneQuestionEvidenceRun);
});

it("classifies run types and defaults to Graph + Skill vs RAG model comparison", () => {
  expect(DEFAULT_RUN_FILTER).toBe("comparison");
  expect(parseRunFilter(null)).toBe("comparison");
  expect(parseRunFilter("one-question")).toBe("one-question");
  expect(parseRunFilter("unknown-filter")).toBe("comparison");

  const fiveArm = {
    mode: "Complex holdout charts",
    metrics: [
      { name: "bare", unit: "fraction" as const, value: 0, total: 6 },
      { name: "paper-rag", unit: "fraction" as const, value: 0, total: 6 },
      { name: "entities", unit: "fraction" as const, value: 1, total: 6 },
      { name: "full-graph", unit: "fraction" as const, value: 2, total: 6 },
      { name: "guided-graph", unit: "fraction" as const, value: 5, total: 6 },
    ],
  };
  expect(classifyRun(fiveArm)).toBe("comparison");
  expect(runArmSummary(fiveArm)).toEqual([
    { arm: "guided-graph", label: "Graph + skill", score: "5/6", highlight: true },
    { arm: "entities", label: "Entities", score: "1/6", highlight: false },
    { arm: "paper-rag", label: "Papers", score: "0/6", highlight: false },
  ]);

  expect(
    classifyRun({
      mode: "One question · blind selection",
      metrics: [
        { name: "entities", unit: "fraction", value: 42, total: 48 },
        { name: "read-graph", unit: "fraction", value: 42, total: 48 },
        { name: "full-graph", unit: "fraction", value: 39, total: 48 },
      ],
    }),
  ).toBe("one-question");

  expect(
    classifyRun({
      mode: "Combined decisions · sample",
      metrics: [
        { name: "full-graph", unit: "fraction", value: 6, total: 6 },
        { name: "guided-graph", unit: "fraction", value: 6, total: 6 },
      ],
    }),
  ).toBe("skill-ablation");

  expect(
    classifyRun({
      mode: "Patient charts · session graph · sample",
      metrics: [{ name: "full-graph", unit: "fraction", value: 1, total: 2 }],
    }),
  ).toBe("session-draft");

  expect(
    classifyRun({
      mode: "Decision scenarios",
      metrics: [
        { name: "bare", unit: "fraction", value: 18, total: 18 },
        { name: "paper-rag", unit: "fraction", value: 17, total: 18 },
        { name: "entities", unit: "fraction", value: 18, total: 18 },
        { name: "full-graph", unit: "fraction", value: 18, total: 18 },
      ],
    }),
  ).toBe("baseline");

  const grouped = groupOtherSuites([
    { id: "agent-ablation", name: "Agent benchmark", description: "Agents", family: "Agents", count: 83 },
    { id: "reasoning", name: "Reasoning composite", description: "Composite", family: "Reasoning", count: 656 },
    { id: "v18", name: "Clinical safety · v18", description: "Safety", family: "Safety", count: 12 },
  ]);
  expect(grouped.map((g) => g.family)).toEqual(["Reasoning", "Safety"]);
  expect(grouped[0]!.suites[0]!.id).toBe("reasoning");
  expect(formatSuiteMetric({ name: "Composite", unit: "percent", value: 100 })).toBe("100%");
  expect(formatSuiteMetric({ name: "Probes", unit: "fraction", value: 15, total: 15 })).toBe("15/15");
});

it("builds grounded run-level and case-level Judge's Summaries comparing two arms", () => {
  const runCases: Scenario[] = [
    {
      id: "mcl-transplant",
      title: "Skipping transplant?",
      category: "Evidence chart",
      question: "Q1",
      arms: [
        { arm: "entities", overallPass: false, answerPass: false, citationPass: true, toolCalls: 22, emptyLookups: 0, hasResult: true, hasEvidence: true },
        { arm: "guided-graph", overallPass: true, answerPass: true, citationPass: true, toolCalls: 32, emptyLookups: 2, hasResult: true, hasEvidence: true },
      ],
    },
    {
      id: "myeloma-bcma",
      title: "BCMA sequence?",
      category: "Eligibility chart",
      question: "Q2",
      arms: [
        { arm: "entities", overallPass: false, answerPass: false, citationPass: true, toolCalls: 17, emptyLookups: 0, hasResult: true, hasEvidence: true },
        { arm: "guided-graph", overallPass: false, answerPass: false, citationPass: true, toolCalls: 39, emptyLookups: 0, hasResult: true, hasEvidence: true },
      ],
    },
  ];
  const runSummary = buildRunJudgeSummary(runCases, "/evals/test-run", true);
  expect(runSummary?.leftArm).toBe("entities");
  expect(runSummary?.rightArm).toBe("guided-graph");
  expect(runSummary?.headline).toContain("Graph passed 1/2 vs Entities at 0/2");
  expect(runSummary?.rightWins.map((c) => c.id)).toEqual(["mcl-transplant"]);
  expect(runSummary?.bothMissed.map((c) => c.id)).toEqual(["myeloma-bcma"]);

  const runHtml = renderToStaticMarkup(<RunJudgeSummaryCard cases={runCases} path="/evals/test-run" graphSkill />);
  expect(runHtml).toContain("Judge’s summary");
  expect(runHtml).toContain("What worked well");
  expect(runHtml).toContain("What was missing");
  expect(runHtml).toContain("Skipping transplant?");
  expect(runHtml).toContain("BCMA sequence?");

  const detailItem = {
    id: "mcl-transplant",
    title: "Skipping transplant?",
    category: "Evidence chart",
    question: "Q1",
    arms: [
      {
        arm: "entities",
        modelIds: [],
        isError: false,
        result: "Line one history.\nLine two link.",
        telemetry: { toolNames: [], readIds: [], toolCalls: 22, emptyLookups: 0 },
        grade: {
          overallPass: false,
          answerPass: false,
          citationPass: true,
          missingCaveats: ["impact"],
          traps: [],
          missingFigures: [],
          missingReferences: [],
          invalidCitations: [],
        },
        evidence: { history: [1], impact: [] },
      },
      {
        arm: "guided-graph",
        modelIds: [],
        isError: false,
        result: "Line one history.\nTRIANGLE tested superiority rather than formal equivalence.",
        telemetry: { toolNames: [], readIds: [], toolCalls: 32, emptyLookups: 2 },
        grade: {
          overallPass: true,
          answerPass: true,
          citationPass: true,
          missingCaveats: [],
          traps: [],
          missingFigures: [],
          missingReferences: [],
          invalidCitations: [],
        },
        evidence: { history: [1], impact: [2] },
      },
    ],
  };

  const caseSummary = buildCaseJudgeSummary(
    detailItem,
    detailItem.arms[0]!,
    detailItem.arms[1]!,
    true,
    {
      id: "mcl-transplant",
      title: "Q1",
      group: "Evidence chart",
      rubric: [
        ["check", "history", "Patient profile and pending markers"],
        ["check", "impact", "What TRIANGLE actually establishes"],
      ],
    },
  );
  expect(caseSummary.headline).toContain("Graph passed");
  expect(caseSummary.headline).toContain("Entities missed");
  expect(caseSummary.divergences).toHaveLength(1);
  expect(caseSummary.divergences[0]?.checkLabel).toBe("What TRIANGLE actually establishes");
  expect(caseSummary.divergences[0]?.snippet).toContain("TRIANGLE tested superiority");
  expect(caseSummary.missing[0]).toContain("Entities missed What TRIANGLE actually establishes");

  const readerHtml = renderToStaticMarkup(
    <Reader
      cases={runCases}
      item={detailItem}
      graphSkill
      runKey={dev}
      path="/evals/test-run"
      q={new URLSearchParams("view=Grading")}
      change={() => {}}
    />,
  );
  expect(readerHtml).toContain("Judge’s summary");
  expect(readerHtml).toContain("Where the two answers diverged");
  expect(readerHtml).toContain("TRIANGLE tested superiority");
  expect(readerHtml).toContain("Open trace in Graph");
  expect(readerHtml).toContain(`/graph/indolent-mantle-lymphoma?node=decision%3Aindolent-mantle-lymphoma%2Fmantle-cell-lymphoma-decision&amp;run=${dev}&amp;case=mcl-transplant&amp;arm=guided-graph`);

  const toolsHtml = renderToStaticMarkup(
    <Reader
      cases={runCases}
      item={detailItem}
      graphSkill
      runKey={dev}
      path="/evals/test-run"
      q={new URLSearchParams("view=Tools")}
      change={() => {}}
    />,
  );
  expect(toolsHtml).toContain("Open trace in Graph UI");
});

it("renders clean trace cards without raw byte noise, deduplicates PMIDs, and surfaces claim statements inline", () => {
  const toolSteps = [
    {
      index: 1,
      tool: "search_claims",
      target: { query: "nipple margin DCIS" },
      readIds: [],
      resultBytes: 2036,
      matches: [
        {
          id: "wave11i-opbc-nipple-margin-consensus",
          kind: "consensus",
          statement: "OPBC consensus supports nipple excision when DCIS is at ink.",
        },
      ],
    },
    {
      index: 2,
      tool: "search_entities",
      target: { query: "nipple-sparing mastectomy" },
      readIds: [],
      resultBytes: 2754,
    },
    {
      index: 3,
      tool: "get_claim",
      target: { claimId: "wave11i-opbc-nipple-margin-consensus", view: "map" },
      readIds: ["30182349"],
      resultBytes: 1784,
    },
    {
      index: 4,
      tool: "get_paper_results",
      target: { pmid: "30182349", view: "full" },
      readIds: ["30182349"],
      resultBytes: 12073,
    },
    {
      index: 5,
      tool: "get_paper_results",
      target: { pmid: "30182349", view: "full" },
      readIds: [],
      found: false,
      resultBytes: 77,
    },
  ];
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
  expect(html).toContain("Search claims");
  expect(html).toContain("Search entities");
  expect(html).toContain("Get claim");
  expect(html).toContain("Get paper results");
  expect(html).toContain("OPBC consensus supports nipple excision when DCIS is at ink.");
  expect(html).toContain("PMID 30182349");
  expect(html).toContain("Empty");
  // No raw byte sizes cluttering rows
  expect(html).not.toContain("2,754 B");
  expect(html).not.toContain("12,073 B");
  expect(html).not.toContain("1,784 B");
  // Step 4 target PMID should not be repeated in an extra Read row
  const step4Html = html.slice(html.indexOf('id="full-graph-step-4"'), html.indexOf('id="full-graph-step-5"'));
  expect(step4Html).not.toContain("trace-reads-row");
});
