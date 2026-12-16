import { describe, expect, it } from "vitest";
import { formatGrid, parseCell, tableGrid } from "./table-grid";
import { selectTable } from "./jats-text";
import { verifyPaper } from "./verify-fulltext-spans";

// Short structural fixtures from W53–56. No live cache or network needed.
const article = (body: string) => `<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
  <article-id pub-id-type="pmcid">PMC456</article-id></article-meta></front><body><p>Text.</p>${body}</body></article>`;
const table = (head: string, body: string, label = "Table 1.") => `<table-wrap><label>${label}</label>
  <table><thead>${head}</thead><tbody>${body}</tbody></table>
  <table-wrap-foot><fn><p>a Note</p></fn></table-wrap-foot></table-wrap>`;
const grid = (body: string) => tableGrid(article(body), "123", "PMC456");

describe("JATS table geometry and independent quotation checks", () => {
  it("keeps JAMA thin spaces and PLOS period groups separate from physical headings", async () => {
    const xml = article(table(`<tr><th rowspan="2">Variable</th><th colspan="2">Period 2008–2014</th>
      <th rowspan="2">P value</th></tr><tr><th>A (n = 1 600)</th><th>B (n = 90)</th></tr>`,
      `<tr><td>Cases<sup>a</sup></td><td>1 200 (75%)</td><td>9 (10%)</td><td>&lt;0.001</td></tr>
       <tr><td>Other</td><td>−1.0 (−1.3–−0.8)</td><td>1.03 (1.01,<break/>1.06)</td><td/></tr>`));
    const result = tableGrid(xml, "123", "PMC456"), t = result.tables[0];
    expect(t.paths).toEqual([["Variable"], ["Period 2008–2014", "A (n = 1 600)"], ["Period 2008–2014", "B (n = 90)"], ["P value"]]);
    expect(t.candidates[0].contextHeader).toEqual({ location: "Table 1", text: "A (n = 1 600) | B (n = 90)" });
    expect(t.candidates[0].source.text).toBe("Casesa | 1 200 (75%) | 9 (10%) | <0.001");
    expect(t.candidates[0].cells[1].parsed).toMatchObject({ kind: "n-percent", n: 1200, percent: 75 });
    expect(t.candidates[1].source.text).toContain("−1.0 (−1.3–−0.8)");
    expect(t.candidates[1].flags).toEqual(["c4:blank-p"]);
    expect(formatGrid(result).match(/a Note/g)).toHaveLength(1);
    const checks = await verifyPaper("123", t.candidates.map((r, i) => ({ ...r, id: "test-" + i })), async () => new Response(xml));
    expect(checks.map(c => c.status)).toEqual(Array(4).fill("matched-table"));
  });

  it("honours BMJ Open td headers, merged stubs and sparse row positions without repeating a quote", () => {
    const t = grid(table(`<tr><td rowspan="2">Type</td><td rowspan="2">Sex</td><td colspan="2">Observed</td></tr>
      <tr><td>Cases*</td><td>ASR†</td></tr>`, `<tr><td rowspan="2">A</td><td>Male</td><td>12</td><td>3</td></tr>
      <tr><td>Female</td><td>10</td><td>4</td></tr><tr><td colspan="4">Next</td></tr>`)).tables[0];
    expect(t.paths[3]).toEqual(["Observed", "ASR†"]);
    expect(t.candidates[1].cells.map(c => c.column)).toEqual([2, 3, 4]);
    expect(t.candidates[1].source.text).toBe("Female | 10 | 4");
    expect(t.candidates[2].cells[0].colspan).toBe(4);
  });

  it("flags Wiley sibling totals and reversed bounds, retaining numeric footnotes only in source text", () => {
    const t = grid(table(`<tr><th/><th colspan="3">Cases</th><th rowspan="2">95% CI</th></tr>
      <tr><th/><th>Male</th><th>Female</th><th>Total</th></tr>`,
      `<tr><td>A</td><td>10<xref ref-type="table-fn">1</xref></td><td>20</td><td>29</td><td>1.6–1.2</td></tr>`)).tables[0];
    expect(t.candidates[0].source.text).toContain("101 | 20");
    expect(t.candidates[0].cells[1].parsed).toMatchObject({ value: 10 });
    expect(t.candidates[0].flags).toEqual(["c4:check-total", "c5:reversed-bounds"]);
  });

  it("checks swapped percentages against an explicit total and respects rounding", () => {
    const t = grid(table("<tr><th/><th>n (%)</th></tr>", `<tr><td>Total ( <italic>n</italic> )</td><td>397</td></tr>
      <tr><td>A</td><td>191 (51.9)</td></tr><tr><td>B</td><td>206 (48.1)</td></tr>
      <tr><td>C</td><td>1/3 (33.3%)</td></tr><tr><td>D</td><td>1/3 (32%)</td></tr>`)).tables[0];
    expect(t.candidates.map(r => r.flags)).toEqual([[], ["c2:percent-mismatch"], ["c2:percent-mismatch"], [], ["c2:percent-mismatch"]]);
  });

  it("keeps Elsevier breaks and nonbreaking labels and refuses unsafe or unlocatable quotations", () => {
    const head = "<tr><th/><th>N = 1150</th></tr>", body = "<tr><td>Age<break/>years</td><td>60 (20–96)</td></tr>";
    const t = grid(table(head, body, "Table 2") + table(head, body, "Table S1") +
      table(head, "<tr><td>x|y</td><td>1</td></tr>", "Table 3")).tables;
    expect(t[0].candidates[0].source.text).toBe("Age years | 60 (20–96)");
    expect(t[1].candidates).toHaveLength(0);
    expect(t[1].leads).toHaveLength(1);
    expect(t[2].leads).toHaveLength(1);
    expect(() => tableGrid(article(table(head, body)), "1", "PMC456")).toThrow(/identity/);
    expect(grid("<table-wrap><label>Table 1</label><graphic/></table-wrap>").tables[0].problems).toContain("no-xml-rows");
  });

  it("selects printed labels independently of 1-based order", () => {
    const tables = ["Table 2.", "TABLE 1:", "Table S1"].map(label => ({ label }));
    expect(["1", "table 1", "TABLE 2", "S1"].map(s => selectTable(tables, s))).toEqual([tables[0], tables[1], tables[0], tables[2]]);
    expect(() => selectTable(tables, "0")).toThrow(/No table/);
    expect(() => selectTable([...tables, tables[0]], "Table 2")).toThrow(/Ambiguous/);
  });
});

it.each([
  ["P < .001", "", { kind: "p-value", bound: "<", value: 0.001 }],
  ["≤0.05", "P for trend", { kind: "p-value", bound: "≤", value: 0.05 }],
  ["NS", "P", { kind: "missing" }],
  ["49.6 ± 14.9 (18–78)", "", { kind: "mean-sd", mean: 49.6, sd: 14.9, low: 18, high: 78 }],
  ["43.0 (18.9)", "Mean (SD)", { kind: "mean-sd", mean: 43, sd: 18.9 }],
  ["22 (19–35)", "Median (IQR)", { kind: "median-iqr", estimate: 22, low: 19, high: 35 }],
  ["0.81 (95% CI, 0.7 to 0.98)", "", { kind: "interval", estimate: 0.81, low: 0.7, high: 0.98 }],
  ["19 346/20,000", "", { kind: "ratio", numerator: 19346, denominator: 20000 }],
  ["3.2 per 100 000 PY", "", { kind: "rate", numerator: 3.2, denominator: 100000, unit: "PY" }],
  ["19 346", "", { kind: "text" }],
])("parses %s in %s", (text, column, expected) => expect(parseCell(text, column)).toMatchObject(expected));
