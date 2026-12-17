import { describe, expect, it } from "vitest";
import { matchPassage } from "./passageMatch";
import type { ArticleTable } from "./api";

const prose = (text: string) => ({
  sections: [{ id: "s", heading: "Results", level: 1, blocks: [{ id: "p", type: "paragraph" as const, text }] }],
  abstract: [{ id: "a", text: "The abstract gives a different count." }],
});

const row = ["Treatment-related AEs", "40 (35.7)", "6 (5.4)", "22 (32.4)", "1 (1.5)"];
const table = (id: string, rows = [row]): ArticleTable => ({
  id,
  type: "table",
  label: "Table " + id + ".",
  rows,
  headers: [["AE", "Arm " + id]],
});
const tables = (...blocks: ArticleTable[]) => ({
  abstract: [],
  sections: [{ id: "s", heading: "Safety", level: 1, blocks }],
});

describe("passage matching", () => {
  it("keeps original character offsets through dash, quote and whitespace normalization", () => {
    const original = "“Treatment”\u00a0   lasted\n3–5 days (−2—0)";
    const paragraph = "Preface. " + original + ". More text.";
    const m = matchPassage(prose(paragraph), { text: '"Treatment" lasted 3-5 days (-2-0)' });
    expect(m?.block).toBe("p");
    expect(paragraph.slice(m?.start, m?.end)).toBe(original);
  });
  it("prefers the recorded section when the abstract and results repeat a sentence", () => {
    const text = "The abstract gives a different count.";
    expect(matchPassage(prose(text), { text, section: "abstract" })?.block).toBe("a");
    expect(matchPassage(prose(text), { text, section: "full-text" })?.block).toBe("p");
  });
  it("selects the KEYNOTE-522 row by table number or header", () => {
    const paper = tables(table("1"), table("2", [["Adjuvant phase"], row]));
    const text = row.join(" | ");
    expect(matchPassage(paper, { text, location: "Table 2, Adjuvant phase" })).toMatchObject({
      block: "2",
      row: 1,
    });
    expect(matchPassage(paper, { text, tableHeader: "AE | Arm 2" })?.block).toBe("2");
    expect(matchPassage(paper, { text })).toBeNull();
    expect(matchPassage(paper, { text: text.replace("35.7", "35.8") })).toBeNull();
  });
  it("uses event group labels to disambiguate duplicate rows in one table", () => {
    const repeat = ["Hypothyroidism", "1 (0.9)", "0", "3 (4.4)", "0"];
    const paper = tables(table("2", [["Treatment-related AEs"], repeat, ["Immune-mediated AEs"], repeat]));
    const text = repeat.join(" | ");
    expect(matchPassage(paper, { text, location: "Table 2, Immune-mediated events" })?.row).toBe(3);
    expect(matchPassage(paper, { text, location: "Table 2, Treatment-related events" })?.row).toBe(1);
  });
  it("marks approximate numeric anchors and refuses changed estimates", () => {
    const paper = prose("A hazard ratio of 0.72 (95% CI, 0.50 to 0.94) was reported.");
    const text = "hazard ratio: 0.72; 95% CI 0.50–0.94";
    expect(matchPassage(paper, { text })).toMatchObject({ block: "p", approximate: true });
    expect(matchPassage(paper, { text: text.replace("0.72", "0.71") })).toBeNull();
  });
  it("does not hide a changed sign or match a partial number", () => {
    expect(
      matchPassage(prose("The mean difference was −3.2 in 54 patients."), {
        text: "The mean difference was 3.2 in 54 patients.",
      }),
    ).toBeNull();
    expect(matchPassage(prose("25 patients were enrolled."), { text: "5 patients" })).toBeNull();
  });
  it("returns no location for absent or empty evidence", () => {
    expect(matchPassage(prose("No effect"), { text: "The study enrolled 120 participants." })).toBeNull();
    expect(matchPassage(prose("No effect"), {})).toBeNull();
  });
});
