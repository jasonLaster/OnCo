import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { precisionOf, YEAR_EVENT_GROUPS, dateLabel, groupPhrase } from "./year-groups";

/**
 * A year record holds no fact of its own: every line on it is copied from another record, and every id it names has
 * to resolve. These are the tests that keep that true, and the main
 * guard now that the generator is gone, because a generated record is the easiest place in the corpus
 * for a dangling reference to hide: the graph validates the relationship arrays, and a year's events are not in one.
 */
/** The id and route slug of a year record. Years are their own id, so /years/1971/ is the address. */
const yearId = (year: number): string => String(year);

/** The first year the corpus holds a record for every year without a gap. Before this, only the years with something in them. */
const CONTINUOUS_FROM = 1900;

/** A four-digit year from a date string of any of the shapes the corpus uses, or null when there is none. */
function yearOf(date: string): number | null {
  const m = /^(\d{4})/.exec(date.trim());
  if (!m) return null;
  const y = Number(m[1]);
  return y >= 1500 && y <= 2100 ? y : null;
}

/**
 * A date string in the canonical shape (YYYY, YYYY-MM, YYYY-Qn, YYYY-MM-DD), or null when it cannot be read.
 * The corpus writes quarters both ways round ("2027-Q2" on a catalyst, "Q2 2027" in a watch item) and halves as
 * "H1 2027"; a half is recorded as its first quarter, which is the most the source supports.
 */
function canonicalDate(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(s)) return yearOf(s) ? s : null;
  const forward = /^(\d{4})[- ]?Q([1-4])$/i.exec(s);
  if (forward) return yearOf(forward[1]) ? `${forward[1]}-Q${forward[2]}` : null;
  const backward = /^Q([1-4])[ ](\d{4})$/i.exec(s);
  if (backward) return yearOf(backward[2]) ? `${backward[2]}-Q${backward[1]}` : null;
  const half = /^H([12])[ ](\d{4})$/i.exec(s);
  if (half) return yearOf(half[2]) ? `${half[2]}-Q${half[1] === "1" ? "1" : "3"}` : null;
  return null;
}

const g = graph();
const years = [...g.kind("year")].sort((a, b) => a.year - b.year);

describe("year records", () => {
  it("exist, are ids of their own year, and are unique", () => {
    expect(years.length).toBeGreaterThan(100);
    for (const y of years) {
      expect(y.id, `${y.id} is its year`).toBe(yearId(y.year));
      expect(y.id).toMatch(/^\d{4}$/);
      expect(y.name).toContain(String(y.year));
    }
    expect(new Set(years.map((y) => y.id)).size).toBe(years.length);
  });

  it("covers every year without a gap from the year the continuous record starts", () => {
    const modern = years.filter((y) => y.year >= CONTINUOUS_FROM).map((y) => y.year);
    for (let i = 1; i < modern.length; i++) expect(modern[i], `no gap after ${modern[i - 1]}`).toBe(modern[i - 1] + 1);
    // Every year before that has something in it: an empty page there would say nothing, since the early record is a
    // scatter of landmarks rather than a year-by-year reading.
    for (const y of years.filter((y) => y.year < CONTINUOUS_FROM)) expect(y.events.length, `${y.year} is only there because it holds something`).toBeGreaterThan(0);
  });

  it("says so when a year holds nothing rather than being left out", () => {
    const empty = years.filter((y) => y.events.length === 0);
    for (const y of empty) {
      expect(y.year).toBeGreaterThanOrEqual(CONTINUOUS_FROM);
      expect(y.tldr).toMatch(/holds nothing/);
    }
  });

  it("reads every id it names back out of the graph", () => {
    for (const y of years) {
      for (const e of y.events) {
        if (e.from) expect(g.get(e.from), `${y.id}: ${e.from} in "${e.title}"`).toBeTruthy();
        for (const r of e.refs) expect(g.get(r), `${y.id}: ref ${r} in "${e.title}"`).toBeTruthy();
      }
    }
  });

  it("dates every event in its own year, in a shape that matches the precision it claims", () => {
    for (const y of years) {
      for (const e of y.events) {
        expect(yearOf(e.date), `${y.id}: ${e.date}`).toBe(y.year);
        expect(e.precision, `${y.id}: ${e.date}`).toBe(precisionOf(e.date));
        expect(canonicalDate(e.date), `${y.id}: ${e.date} is already canonical`).toBe(e.date);
        expect(YEAR_EVENT_GROUPS).toContain(e.group);
      }
    }
  });

  it("chains the years, so no year is reachable only by search", () => {
    for (const y of years) {
      expect(g.incoming(y.id).size, `${y.id} has an inbound link`).toBeGreaterThan(0);
      for (const r of y.related) expect(g.get(r)?.kind, `${y.id} relates only to its neighbours`).toBe("year");
    }
    // A chain, not a star: the first year points forwards only and the last points back only.
    expect(years[0].related).toEqual([yearId(years[1].year)]);
    expect(years[years.length - 1].related).toEqual([yearId(years[years.length - 2].year)]);
  });

  it("lists no event twice and no paper both as a record and as a person's listing", () => {
    for (const y of years) {
      // A line's identity is everything a reader sees: two approvals of one product in one region in one year are
      // two facts about two indications, and the note is what tells them apart.
      const keys = y.events.map((e) => `${e.group}|${e.date}|${e.title}|${e.from ?? ""}|${e.note ?? ""}`);
      expect(new Set(keys).size, `${y.id} has no duplicate line`).toBe(keys.length);
      const papers = new Set(y.events.filter((e) => e.group === "paper").map((e) => e.title.toLowerCase()));
      for (const e of y.events.filter((e) => e.group === "person-paper")) expect(papers.has(e.title.toLowerCase()), `${y.id}: "${e.title}" is listed twice`).toBe(false);
    }
  });
});

describe("date reading", () => {
  it("reads every shape the corpus writes a date in, and refuses the rest", () => {
    expect(canonicalDate("2011-08-26")).toBe("2011-08-26");
    expect(canonicalDate("2011-08")).toBe("2011-08");
    expect(canonicalDate("2011")).toBe("2011");
    expect(canonicalDate("2027-Q2")).toBe("2027-Q2");
    expect(canonicalDate("Q2 2027")).toBe("2027-Q2");
    expect(canonicalDate("H2 2027")).toBe("2027-Q3");
    // A NICE technology appraisal number and a premarket approval number both look like years to a loose reader.
    expect(canonicalDate("NICE TA1136")).toBeNull();
    expect(canonicalDate("P160002")).toBeNull();
    expect(canonicalDate("2019 to 2022")).toBeNull();
    expect(canonicalDate("")).toBeNull();
  });

  it("writes a date the way a reader says it", () => {
    expect(dateLabel("2011-08-26")).toBe("26 August 2011");
    expect(dateLabel("2011-08")).toBe("August 2011");
    expect(dateLabel("2027-Q2")).toBe("Q2 2027");
    expect(dateLabel("1971")).toBe("1971");
  });

  it("counts in step with its own label", () => {
    expect(groupPhrase("approval", 1)).toBe("1 approval");
    expect(groupPhrase("approval", 12)).toBe("12 approvals");
    expect(groupPhrase("history", 1)).toBe("1 landmark");
  });
});
