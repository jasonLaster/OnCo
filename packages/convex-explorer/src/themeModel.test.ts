import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Edition, Question } from "./researchModel";
import { consequences, evidenceGroups, filterRoster, forecastScore, readTheme, researchView, themeUrl, type Forecast, type Roster, type Theme } from "./themeModel";

const convex = await import("convex/server").catch(() => null);
const source = { publisher: "Library", date: "2025-02-01", access: "full-primary", url: "https://library.example/post" };
const question: Question = {
  id: "library", kind: "hypothesis", title: "Library loans", topic: "Library",
  question: "Will loans rise?", scope: "Compare annual loans per reader.", routes: [], gates: [], related: [], watch: [],
  statements: [{ id: "speech", author: "Finch", authorId: "finch", source, summary: "Loans may rise.",
    modality: "hedged", form: "directional-forecast", scoring: "unscorable-unbounded", test: "Count loans", watch: "Next year",
    claims: [{ id: "loans", role: "attributed", text: "Loans will rise" },
      { id: "reach", role: "editorial-test", text: "Reach will increase" }],
    revisions: [{ source: { ...source, date: "2025-03-01" }, summary: "Narrower claim", withdrawn: false }] }],
  evidence: ["prior", "survey", "followup"].map((id, i) => ({
    id, group: i ? "sample" : "archive", title: "Loan report", type: "inventory", finding: "More loans", limitation: "One city",
    source: { ...source, url: "https://library.example/" + id, date: ["2025-01-01", "2025-03-02", "2025-04-01"][i]! },
    lines: [{ target: "loans", relation: "supports", reason: "Counts" }],
    withdrawal: i ? undefined : { ...source, date: "2025-04-02", url: "https://library.example/notice" },
  })),
  history: [
    { date: source.date, status: { loans: "indirect", reach: "untested" }, forecasts: {}, inactive: [] },
    { date: "2025-05-01", status: { loans: "supported", reach: "contradicted" }, forecasts: {}, inactive: ["prior"] },
  ],
  sensitivity: [{ group: "sample", changes: { loans: "untested" } }],
};
const bet: Question = { ...question, id: "school", kind: "bet", question: "Will more schools join?",
  scope: "Track new schools over one year.", statements: [], evidence: [], history: [], sensitivity: [] };
const refs = ["survey"];
const f: Forecast = {
  id: "next", question: "More loans next year?", why: "New inventory", probability: 70, refs,
  issued: "2025-05-01", by: "2026-03-01", resolver: "Library", url: source.url,
  yes: "More loans", no: "At most the same", unresolved: "Unavailable",
};
const theme: Theme = {
  id: "books", name: "Books", headline: "Loans rose", lead: "One branch", cases: [question.id], stance: "narrow",
  caseFor: { text: "Reported growth", refs }, rival: { text: "One branch only", refs },
  verdict: { text: "Local growth", refs }, search: { text: "Checked reports", refs },
  events: [{ ref: "speech", kind: "voice", change: "First prediction" },
    { ref: "prior", kind: "withdrawn", change: "Earlier report" },
    { ref: "speech-revision-1", kind: "revision", change: "Narrower claim" },
    { ref: "prior-withdrawal", kind: "withdrawn", change: "Publisher notice" }],
  authors: [{ statement: "speech", reading: "updated", before: "One branch", after: "Local growth", refs: ["speech-revision-1"] }],
  assumptions: [["supply"], ["loans", "supply"], ["reach"], ["impact", "loans", "reach"]].map(([id, ...needs]) =>
    ({ id: id!, name: id!, status: "open", needs, why: "Annual report", consequence: "Reconsider", refs })),
  forecasts: [f], milestones: [{ event: "Annual report", ref: "survey", up: "More", down: "Fewer" }],
};
const edition: Edition = { cards: [question], hash: "test", asOf: "2025-05-01", analysis: { themes: [theme] } };

describe("research themes", () => {
  it("defaults to themes while preserving earlier releases and question links", () => {
    const view = (q = "", id = "", input = edition) => researchView(input, id, new URLSearchParams(q));
    expect(view()).toBe("themes");
    for (const key of ["on", "topic", "author", "kind", "q"]) expect(view(key + "=x")).toBe("questions");
    expect(view("", "library")).toBe("questions");
    expect(view("view=authors&author=finch")).toBe("authors");
    expect(view("view=forecasts")).toBe("forecasts");
    expect(view("view=themes", "books")).toBe("themes");
    expect(view("view=themes", "", { ...edition, analysis: undefined })).toBe("questions");
    expect(themeUrl("books", "forecasts", { call: "next" })).toBe("/research/books?view=themes&part=forecasts&call=next");
  });

  it("uses the first case selected by the editor, independent of the order of the cards", () => {
    const selection = { ...theme, cases: [bet.id, question.id] };
    const view = readTheme({ ...edition, cards: [question, bet] }, selection);
    expect(view.primary).toBe(bet);
    expect(view.authors[0]?.card).toBe(question.id);
  });

  it.skipIf(!convex)("puts the question before the assessment on the cover, in the list and across reader tabs", async () => {
    const { Board } = await import("./Research");
    const second = { ...theme, id: "schools", name: "Schools", cases: [bet.id, question.id], headline: "One school joined" };
    const input = { ...edition, cards: [question, bet], analysis: { themes: [theme, second] } };
    const render = (id = "", part = "analysis") => renderToStaticMarkup(createElement(Board, {
      edition: input, id, params: new URLSearchParams({ view: "themes", part }),
    }));
    const cover = render();
    expect(cover).toContain("The hypothesis");
    expect(cover).toContain("<h2>" + question.question + "</h2>");
    expect(cover).toContain(question.scope);
    expect(cover).not.toContain(bet.scope);
    expect(cover).toContain(bet.question);
    expect(cover).not.toContain(second.headline);
    const single = render(theme.id);
    expect(single).toContain('href="/research/library"');
    expect(single).not.toContain("Other questions in this theme");
    expect(single.match(/Will loans rise\?/g)).toHaveLength(1);
    for (const part of ["analysis", "timeline", "evidence", "stress", "forecasts"]) {
      const html = render(second.id, part);
      expect(html).toContain("The bet");
      expect(html).toContain('href="/research/school"');
      expect(html).toContain("<h2>" + bet.question + "</h2>");
      expect(html).toContain("<p>" + second.headline + "</p>");
      expect(html).toContain(bet.scope);
      expect(html.indexOf(bet.question)).toBeLessThan(html.indexOf("OnCo’s test"));
      expect(html.indexOf("OnCo’s test")).toBeLessThan(html.indexOf(bet.scope));
      expect(html.indexOf(bet.scope)).toBeLessThan(html.indexOf("OnCo’s assessment"));
      expect(html.indexOf("OnCo’s assessment")).toBeLessThan(html.indexOf(second.headline));
      if (part === "analysis") {
        expect(html).toContain("Other questions in this theme");
        expect(html).toContain(question.question);
        expect(html).toContain(second.lead);
      }
    }
  });

  it.skipIf(!convex)("keeps validation separate from author claims and adoption, even on a dated question", async () => {
    const { Board } = await import("./Research");
    const withGates = { ...bet, gates: [
      { id: "funding", name: "Commercial backing", test: "An investor has signed." },
      { id: "outcome", name: "Clinical benefit", test: "People benefit." },
      { id: "access", name: "Access & production", test: "People can get it." },
    ] };
    const render = (id: string, data: Edition = { ...edition, cards: [question, withGates] }) =>
      renderToStaticMarkup(createElement(Board, { edition: data, id, params: new URLSearchParams("on=2025-03-01") }));
    const dated = render(question.id);
    expect(dated).toContain("OnCo’s test");
    expect(dated).toContain(question.scope);
    expect(dated).toContain("How to check the original claim");
    expect(dated.indexOf(question.scope)).toBeLessThan(dated.indexOf("Loans may rise."));
    const gates = render(bet.id);
    expect(gates).toContain("Evidence in patients");
    expect(gates).toContain("Access and adoption");
    expect(gates.indexOf("People benefit.")).toBeLessThan(gates.indexOf("Access and adoption"));
    expect(gates.indexOf("Access and adoption")).toBeLessThan(gates.indexOf("An investor has signed."));
    expect(gates.indexOf("Access and adoption")).toBeLessThan(gates.indexOf("People can get it."));
    const old = render(question.id, { ...edition, analysis: undefined });
    expect(old).toContain(question.scope);
    expect(old).not.toContain("OnCo’s test");
  });

  it("dates statements, revisions and retractions separately and excludes editorial tests from credit", () => {
    const view = readTheme(edition, theme);
    expect(view.events.map(e => e.ref)).toEqual(["prior", "speech", "speech-revision-1", "prior-withdrawal"]);
    expect(view.events.at(-1)?.origin.source.url).toContain("notice");
    expect(view.authors[0]!.claims).toEqual([{ id: "loans", text: "Loans will rise", then: "indirect", now: "supported" }]);
    expect(view.families).toHaveLength(1);
    expect(view.families[0]!.reports.map(x => x.id)).toEqual(["survey", "followup"]);
    expect(view.families[0]!.changes[0]).toMatchObject({ label: "Loans will rise", before: "supported", after: "untested" });
  });

  it("traces transitive dependencies, leaves independent branches alone and never changes published odds", () => {
    const lost = (id: string) => consequences(theme.assumptions, id).map(a => a.id);
    expect(lost("supply")).toEqual(["loans", "impact"]);
    expect(lost("reach")).toEqual(["impact"]);
    expect(lost("impact")).toEqual([]);
    expect(lost("")).toEqual([]);
    expect(theme.forecasts[0]?.probability).toBe(70);
  });

  it("counts one report for multiple questions, retains links and excludes withdrawn support", () => {
    const second = { ...question, id: "branch", evidence: [question.evidence[1]!] };
    const groups = evidenceGroups([question, second]);
    expect(groups).toHaveLength(2);
    const archive = groups.find(g => g.group === "archive")!;
    expect(archive.active).toBe(false);
    expect(archive.relationships.size).toBe(0);
    const sample = groups.find(g => g.group === "sample")!;
    expect(sample.active).toBe(true);
    expect(sample.reports.map(r => r.reading.id)).toEqual(["followup", "survey"]);
    expect(sample.reports[1]!.links.map(l => l.question.id)).toEqual(["library", "branch"]);
  });

  it("scores only resolved editorial probabilities as fractions", () => {
    const decision = (result: "yes" | "no" | "unresolved") =>
      ({ ...f, decision: { result, reviewed: "2026-03-02", reason: "Checked", source } });
    expect(forecastScore([f, decision("unresolved")])).toEqual({ count: 0, score: null });
    const score = forecastScore([decision("yes"), decision("no"), f, decision("unresolved")]);
    expect(score.count).toBe(2);
    expect(score.score).toBeCloseTo((0.09 + 0.49) / 2);
  });

  it("keeps the trial, product, sponsor and result denominators distinct as filters combine", () => {
    const table: Roster = {
      asOf: edition.asOf, ref: "source", theme: theme.id,
      issuers: ["a", "b"].map(id => ({ id, name: id, lead: id, filing: id + "-cover" })),
      rows: ["a", "a", "b"].map((sponsor, i) => ({
        nct: "NCT0000000" + i, sponsor, product: i === 2 ? "new" : "old", date: edition.asOf,
        enrolling: i > 0, firstResult: i === 0 ? "2025-02-01" : undefined,
      })),
    };
    expect(filterRoster(table, false, "")).toMatchObject({ products: 2, posted: 1, sponsors: [{ count: 2 }, { count: 1 }] });
    expect(filterRoster(table, true, "b")).toMatchObject({ products: 1, posted: 0, sponsors: [{ id: "a", count: 1 }] });
    expect(table.rows).toHaveLength(3);
  });

  it.skipIf(!convex)("renders the source trail, limits historical views and keeps old releases readable", async () => {
    const { Board } = await import("./Research");
    const render = (q: string, id = "", input = edition) =>
      renderToStaticMarkup(createElement(Board, { edition: input, id, params: new URLSearchParams(q) }));
    expect(render("")).toContain("Read the analysis");
    expect(render("view=themes", "books")).toContain('aria-haspopup="dialog"');
    const timeline = render("view=themes&part=timeline", "books");
    expect(timeline).toContain("Current question");
    expect(timeline).not.toContain("library?on=2025-01-01");
    expect(render("view=authors")).toContain("At publication");
    expect(render("view=authors&on=2025-02-02")).not.toContain("Our assessment");
    expect(render("view=themes&part=forecasts", "books")).toContain(f.unresolved);
    expect(render("", "library", { ...edition, analysis: undefined })).not.toContain("Read the analysis");
  });
});
