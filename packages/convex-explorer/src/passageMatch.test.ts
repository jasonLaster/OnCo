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

// INTRIGUE (PMC12225728) Table 2 as the reader receives it, and the flattened quote stored for
// gist-treatment/gist-intrigue-final-stop.
const intrigue: ArticleTable = {
  id: "t11",
  type: "table",
  label: "TABLE 2.",
  headers: [["TEAE Summary", "Ripretinib (n = 223), No. (%)", "Sunitinib (n = 221), No. (%)", "Total (N = 444), No. (%)"]],
  rows: [
    ["Any TEAE a", "221 (99)", "219 (99)", "440 (99)"],
    ["Any drug-related TEAE b", "211 (95)", "214 (97)", "425 (96)"],
    ["Any grade 3/4 TEAE", "96 (43)", "149 (67)", "245 (55)"],
    ["Any grade 3/4 drug-related TEAE", "61 (27)", "128 (58)", "189 (43)"],
    ["Any treatment-emergent SAE", "64 (29)", "61 (28)", "125 (28)"],
    ["Any drug-related treatment-emergent SAE", "19 (9)", "22 (10)", "41 (9)"],
    ["Any TEAE leading to dose reduction", "45 (20)", "107 (48)", "152 (34)"],
    ["Any TEAE leading to dose interruption", "70 (31)", "95 (43)", "165 (37)"],
    ["Any TEAE leading to treatment discontinuation", "11 (5)", "20 (9)", "31 (7)"],
    ["Any TEAE leading to death", "6 (3)", "8 (4)", "14 (3)"],
    ["Any drug-related TEAE leading to death", "0", "1 (0.5)", "1 (0.2)"],
  ],
};
const intrigueQuote =
  "TEAE Summary Ripretinib (n = 223), No. (%) Sunitinib (n = 221), No. (%) Total (N = 444), No. (%)\n" +
  "Any TEAEa 221 (99) 219 (99) 440 (99)\nAny drug-related TEAEb 211 (95) 214 (97) 425 (96)\n" +
  "Any grade 3/4 TEAE 96 (43) 149 (67) 245 (55)\nAny grade 3/4 drug-related TEAE 61 (27) 128 (58) 189 (43)\n" +
  "Any treatment-emergent SAE 64 (29) 61 (28) 125 (28)\nAny drug-related treatment-emergent SAE 19 (9) 22 (10) 41 (9)\n" +
  "Any TEAE leading to dose reduction 45 (20) 107 (48) 152 (34)\nAny TEAE leading to dose interruption 70 (31) 95 (43) 165 (37)\n" +
  "Any TEAE leading to treatment discontinuation 11 (5) 20 (9) 31 (7)";

describe("flattened multi-row table quotes", () => {
  const location = "Table 2, Any TEAE leading to treatment discontinuation, treated population";
  it("matches the INTRIGUE quote in place and attaches the note to the row the location names", () => {
    const m = matchPassage(tables(table("1"), intrigue), { text: intrigueQuote, section: "full-text", location });
    expect(m).toMatchObject({ block: "t11", row: 8, rows: [0, 1, 2, 3, 4, 5, 6, 7, 8], approximate: false });
  });
  it("matches two rows joined on one line with a column dropped, and falls back to the first row", () => {
    const text = "Any grade 3/4 TEAE 96 (43) 149 (67); Any TEAE leading to death 6 (3) 8 (4)";
    expect(matchPassage(tables(intrigue), { text })).toMatchObject({ block: "t11", row: 2, rows: [2, 9] });
  });
  it("refuses a flattened quote with one changed number", () => {
    expect(matchPassage(tables(intrigue), { text: intrigueQuote.replace("20 (9)", "20 (8)"), location })).toBeNull();
    expect(matchPassage(tables(intrigue), { text: "Any TEAE leading to death 6 (3) 8 (4) 14 (3)" })).toMatchObject({
      row: 9,
    });
  });
});
