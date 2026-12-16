import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OpsDashboardView } from "@/components/OpsDashboard";
import type { OpsDashboard } from "@/lib/ops-dashboard";
import policy from "../packages/convex-mirror/convex/opsPrivacy.json";
import { scoreboard } from "./ops-snapshot";
import { evaluateConsistency } from "./reasoning/eval-corpus-consistency";

describe("corpus consistency scoreboard", () => {
  const report = evaluateConsistency([], [], {});
  report.stalePapers.push({ pmid: "31011206", field: "summary", text: "Never publish this passage" });
  report.unreferenced.push({ pmid: "31011206", row: "/tmp/private" });
  report.counts.stale = 1;
  report.counts.unreferenced = 1;
  const board = scoreboard([], null, null, report);
  const suite = (b: typeof board) => b.suites.find(s => s.suite === "Corpus consistency")!;

  it("passes only measured runs above the floor", () => {
    expect(suite(scoreboard([], null, null))).toMatchObject({ status: "unavailable", measured: null });
    expect(suite(board).status).toBe("baseline gap");
    expect(suite(scoreboard([], null, null, { ...report, belowFloor: [] })).status).toBe("passing");
  });

  it("renders only public counts and fixed wording", () => {
    for (const value of Object.values(suite(board))) {
      if (value) expect(value).not.toMatch(new RegExp(policy.private.join("|"), "i"));
    }
    const snapshot = JSON.parse(readFileSync("public/ops-dashboard.json", "utf8")) as OpsDashboard;
    const html = renderToStaticMarkup(createElement(OpsDashboardView, {
      state: { source: "snapshot", data: { ...snapshot, evalScoreboard: board } },
    }));
    expect(html).toContain("Corpus consistency");
    expect(html).toContain(suite(board).measured);
    expect(html).not.toMatch(/31011206|Never publish|\/tmp\/private/);
  });
});

describe.each(["Clinical trial Ask", "Safety and toxicity Ask", "Held out Ask"])("%s scoreboard", name => {
  const report = {
    floors: { passed: 3, retrieved: 14, figuresStated: 5, trapsAvoided: 3, caveatsStated: 0 },
    summary: { probes: 15, passed: 3, retrieved: 14, figuresStated: 5, trapsChecked: 4, trapsAvoided: 3,
      caveatsRequired: 4, caveatsStated: 0, gaps: { "trap-gap": 1 } },
    belowFloor: [] as string[],
    scores: [{ pmid: "32029509", question: "Never publish", answer: "/tmp/private" }],
  };
  const board = (data: typeof report | null) => name === "Clinical trial Ask"
    ? scoreboard([], null, null, null, data)
    : name === "Safety and toxicity Ask" ? scoreboard([], null, null, null, null, data)
    : scoreboard([], null, null, null, null, null, data);
  const suite = (data: typeof report | null) => board(data).suites.find(s => s.suite === name)!;

  it("distinguishes missing scores and component regressions from runs at the floor", () => {
    expect(suite(null)).toMatchObject({ status: "unavailable", measured: null });
    expect(suite(report).status).toBe("passing");
    expect(suite({ ...report, floors: { ...report.floors, caveatsStated: 1 } }).floor).toMatch(/1 caveat$/);
    expect(suite({ ...report, belowFloor: ["retrieved"], summary: { ...report.summary, retrieved: 13 } }).status).toBe("baseline gap");
  });

  it("renders only counts and fixed public wording", () => {
    for (const value of Object.values(suite(report))) {
      if (value) expect(value).not.toMatch(new RegExp(policy.private.join("|"), "i"));
    }
    const snapshot = JSON.parse(readFileSync("public/ops-dashboard.json", "utf8")) as OpsDashboard;
    const html = renderToStaticMarkup(createElement(OpsDashboardView, {
      state: { source: "snapshot", data: { ...snapshot, evalScoreboard: board(report) } },
    }));
    expect(html).toContain(name);
    expect(html).toContain("3 of 15 passed");
    expect(html).toContain("0 of 4 caveats stated");
    expect(html).not.toMatch(/32029509|Never publish|\/tmp\/private|trap-gap/);
  });
});
