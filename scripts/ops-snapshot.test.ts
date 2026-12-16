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
