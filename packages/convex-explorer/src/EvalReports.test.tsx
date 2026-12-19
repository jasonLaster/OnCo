import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EvalReports } from "./EvalReports";
import { EVAL_REPORTS } from "./evalReportsData";
import { EvalTabs } from "./Evals";

describe("EvalReports", () => {
  it("renders the Reports tab in EvalTabs and highlights it when active", () => {
    const out = html(<EvalTabs view="reports" />);
    expect(out).toContain('aria-current="page" href="/evals/reports"');
    expect(out).toContain(">Reports</a>");
  });

  it("renders the /evals/reports index with Report #1, KPIs, and direct run links", () => {
    const out = html(<EvalReports slug="" tabs={<EvalTabs view="reports" />} />);
    expect(out).toContain("Evaluation reports");
    expect(out).toContain("Report #1");
    expect(out).toContain('href="/evals/reports/complex-charts-graph-skill"');
    expect(out).toContain("5 / 6");
    expect(out).toContain("12 / 12");
    expect(out).toContain("70 / 70");
    expect(out).toContain("set=holdout&amp;run=e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30");
    expect(out).toContain("set=complex&amp;run=62ce620f3567e3d07125afbb2eacc8c33535afcb28687e1627e9902b11104db1");
    expect(out).toContain("set=plans&amp;run=74b4e53f97974c4382efa1a6ebf5083447b59096b605ed9612ce9155d173eebd");
  });

  it("renders Report #1 with saturation analysis, skill mechanisms, 5-arm examples, and links to all 20 cases", () => {
    const report = EVAL_REPORTS[0]!;
    const out = html(<EvalReports slug={report.slug} tabs={<EvalTabs view="reports" />} />);

    expect(out).toContain(report.title.replace(/&/g, "&amp;"));
    expect(out).toContain("Breaking ceiling saturation");
    expect(out).toContain("How the Graph Research Skill Works");
    expect(out).toContain("Chart Reconciliation &amp; Stopping Discipline");
    expect(out).toContain("Graph-to-Prose Synthesis");
    // Does not frame around v1/v2/v3 skill iteration history
    expect(out).not.toMatch(/\bSkill v[123]\b/i);

    // SVG chart + all 5 arms
    expect(out).toContain("<svg");
    for (const arm of ["A · bare", "B · paper-rag", "C · entities", "D · full-graph", "E · guided-graph"]) {
      expect(out).toContain(arm);
    }

    // Direct links to every run and every individual case across holdout (6) and dev (14)
    for (const run of report.runs) {
      expect(out).toContain(run.runKey);
    }
    const allCaseIds = report.caseGroups.flatMap(g => g.rows.map(r => r.id));
    expect(allCaseIds).toHaveLength(20);
    for (const caseId of allCaseIds) {
      expect(out).toContain("case=" + caseId);
    }
    // Explorer decision & claim deep links inside Report #1
    expect(out).toContain("/slices/indolent-mantle-lymphoma?kind=decision-model&amp;decision=mantle-cell-lymphoma-decision");
    expect(out).toContain("/claims?sliceId=pancreatic-first");
  });

  it("renders an empty state for an unknown report slug", () => {
    const out = html(<EvalReports slug="does-not-exist" tabs={<EvalTabs view="reports" />} />);
    expect(out).toContain("Unknown evaluation report");
    expect(out).toContain('href="/evals/reports"');
  });
});
