import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { atDate, dayFor, matches, scoreReason, standings, type Question, type Statement } from "./researchModel";

// The standalone Explorer install supplies Convex. The root checkout can still test the reader model.
const convex = await import("convex/server").catch(() => null);

const source = { url: "https://publisher.example/article", publisher: "Library", date: "2025-02-01", access: "full-primary" };
const statement: Statement = {
  id: "forecast", author: "Elliot Example", authorId: "author", source,
  summary: "Libraries may publish more datasets.", modality: "hedged", form: "directional-forecast",
  scoring: "unscorable-unbounded", test: "Count releases", watch: "An updated register",
  claims: [{ id: "first", role: "attributed", text: "The count will grow" }], revisions: [],
};
const later: Statement = {
  ...statement, source: { ...source, date: "2025-03-01" }, id: "other", author: "Finch", authorId: "finch",
  claims: [{ id: "second", role: "attributed", text: "New datasets will be free" }],
  scoring: "scorable-forecast", revisions: [{ source: { ...source, date: "2025-04-01" }, summary: "Scope narrowed", withdrawn: false }],
};
const card: Question = {
  id: "library", title: "Dataset releases", topic: "Library", kind: "hypothesis", question: "Will the count grow?",
  scope: "Annual", watch: [], related: [], gates: [], routes: [], statements: [statement, later],
  evidence: ["initial", "followup"].map((id, i) => ({
    id, group: "register", title: "Lending results", type: "inventory", finding: "More datasets", limitation: "Annual",
    source: { ...source, date: i ? "2025-03-02" : "2025-02-02" },
    withdrawal: { ...source, date: "2025-05-01" },
    lines: ["first", "second"].map(target => ({ target, relation: "supports", reason: "Reported" })),
  })),
  history: [
    { date: "2025-02-01", status: {}, forecasts: { forecast: "unscored" }, inactive: [] },
    { date: "2025-03-01", status: {}, forecasts: { other: "pending" }, inactive: [] },
    { date: "2025-04-01", status: {}, forecasts: { other: "met" }, inactive: ["initial"] },
    { date: "2025-05-01", status: {}, forecasts: { other: "overdue-for-review" }, inactive: ["initial", "followup"] },
  ],
};

describe("research reader", () => {
  it.skipIf(!convex)("uses the public query, links the original, and names the date buttons by their visible text", async () => {
    const { Board, researchBoard } = await import("./Research");
    expect(convex!.getFunctionName(researchBoard)).toBe("researchBoard:current");
    const html = renderToStaticMarkup(createElement(Board, {
      edition: { hash: "test", asOf: "2025-05-01", cards: [card] }, id: card.id, params: new URLSearchParams("on=2025-02-08"),
    }));
    expect(html).toContain('href="' + source.url + '"');
    expect(html).toContain(statement.summary);
    expect(html).not.toContain(later.author);
    expect(html).toContain("Later retracted");
    for (const text of ["Earlier", "Later"]) {
      const btn = html.match(new RegExp('<button aria-label="' + text + ' date"[^>]*>(.*?)</button>'))?.[1];
      expect(btn?.replace(/<[^>]+>/g, "").trim()).toBe(text);
    }
  });
  it("reconstructs the right speakers, claim links and revisions for a given date", () => {
    const early = atDate(card, "2025-02-08");
    expect(early.statements).toHaveLength(1);
    expect(early.evidence).toHaveLength(1);
    expect(early.evidence[0]!.lines.map(l => l.target)).toEqual(["first"]);
    expect(early.evidence[0]!.withdrawal?.date).toBe("2025-05-01");
    const later = atDate(card, "2025-03-02");
    expect(later.statements[1]!.revisions).toEqual([]);
    expect(atDate(card, "2025-04-01").statements[1]!.revisions).toHaveLength(1);
  });
  it("counts related readings once and removes withdrawn evidence from active totals", () => {
    expect(atDate(card, "2025-02-01").studies).toBe(0);
    expect(atDate(card, "2025-03-05").studies).toBe(1);
    expect(atDate(card, "2025-04-01").studies).toBe(1);
    const withdrawn = atDate(card, "2025-05-01");
    expect(withdrawn.studies).toBe(0);
    expect(withdrawn.evidence).toHaveLength(2);
  });
  it("ranks only eligible resolved forecasts and reopens the score after withdrawal", () => {
    const read = (day: string) => standings([atDate(card, day)]);
    expect(read("2025-03-01").every(row => row.rank === null)).toBe(true);
    expect(read("2025-04-01")[0]).toMatchObject({ id: "finch", rank: 1, rate: 1 });
    expect(read("2025-04-01")[1]).toMatchObject({ id: "author", rank: null, rate: null });
    expect(read("2025-05-01").find(r => r.id === "finch")).toMatchObject({ scored: 0, pending: 1, rank: null });
    expect(scoreReason(statement)).toBe("No fixed scoring rule");
  });
  it("combines filters and searches authors, claims and dated evidence", () => {
    const before = atDate(card, "2025-02-08");
    const filters = { q: "Eliot grow lending", author: "author", topic: "Library", kind: "hypothesis" };
    expect(matches(before, filters)).toBe(true);
    expect(matches(before, { ...filters, q: "Elliot" })).toBe(true);
    expect(matches(before, { ...filters, author: "finch" })).toBe(false);
    expect(matches(before, { ...filters, q: "free" })).toBe(false);
    expect(matches(before, { ...filters, kind: "bet" })).toBe(false);
  });
  it("rejects invalid dates and dates beyond the edition", () => {
    const last = "2025-05-01";
    for (const raw of [null, "", "2025-02-29", "2025-05-02", "2024-12-32"]) expect(dayFor(raw, last)).toBe(last);
    expect(dayFor("2024-02-29", last)).toBe("2024-02-29");
  });
});
