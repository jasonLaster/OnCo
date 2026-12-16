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
  it("keeps inline Extended Data headings, rows and notes distinct from the same ordinary table number", async () => {
    const head = "<tr><th/><th>Grade 1/2 (%)</th></tr>", body = "<tr><td>Event</td><td>2</td></tr>";
    const xml = article(table("<tr><th/><th>Control</th></tr>", body, "Table 3") +
      table(head, body, "Extended Data Table 3."));
    const [ordinary, extended] = tableGrid(xml, "123", "PMC456").tables;
    expect(ordinary.candidates[0].contextHeader.location).toBe("Table 3");
    expect(extended.problems).toEqual([]);
    const row = extended.candidates[0];
    expect(row.source.location).toBe("Extended Data Table 3");
    expect(row.contextHeader).toEqual({ location: "Extended Data Table 3", text: " | Grade 1/2 (%)" });
    expect(extended.footnoteCandidates[0].location).toBe("Extended Data Table 3 footnote");
    const checks = await verifyPaper("123", [{ ...row, id: "extended" }], async () => new Response(xml));
    expect(checks.map(c => c.status)).toEqual(["matched-table", "matched-table"]);
  });

  it("withholds ambiguous, supplementary and unnumbered Extended Data headers", () => {
    const wrap = (label: string) => table("<tr><th>Arm</th></tr>", "<tr><td>A</td></tr>", label);
    const tables = grid(["Extended Data Table 2", "Extended Data Table 2.", "Extended Data Table",
      "Supplementary Table S1"].map(wrap).join("")).tables;
    for (const [i, t] of tables.entries()) {
      expect(t.problems).toContain(i < 2 ? "duplicate-number" : "unnumbered-or-supplementary");
      expect(t.candidates).toHaveLength(0);
    }
  });

  it("keeps JAMA thin spaces and PLOS period groups separate from physical headings", async () => {
    const xml = article(table(`<tr><th rowspan="2">Variable</th><th colspan="2">Period 2008–2014</th>
      <th rowspan="2">P value</th></tr><tr><th>A (n = 1 600)</th><th>B (n = 90)</th></tr>`,
      `<tr><td>Cases<sup>a</sup></td><td>1 200 (75%)</td><td>9 (10%)</td><td>&lt;0.001</td></tr>
       <tr><td>Other</td><td>−1.0 (−1.3–−0.8)</td><td>1.03 (1.01,<break/>1.06)</td><td/></tr>`));
    const result = tableGrid(xml, "123", "PMC456"), t = result.tables[0];
    expect(t.paths).toEqual([["Variable"], ["Period 2008–2014", "A (n = 1 600)"], ["Period 2008–2014", "B (n = 90)"], ["P value"]]);
    expect(t.candidates[0].contextHeader).toEqual({ location: "Table 1", text: "A (n = 1 600) | B (n = 90)" });
    expect(t.candidates[0].source.text).toBe("Cases a | 1 200 (75%) | 9 (10%) | <0.001");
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
    expect(t.candidates[0].source.text).toContain("10 1 | 20");
    expect(t.candidates[0].cells[1].parsed).toMatchObject({ value: 10 });
    expect(t.candidates[0].flags).toEqual(["c4:check-total", "c5:reversed-bounds"]);
  });

  it("separates bare and referenced markers without parsing powers as estimates", () => {
    const t = grid(table("<tr><th>Label</th><th>RR</th><th>RR</th><th>RR</th><th>RR</th></tr>",
      `<tr><td>Model<sup>a</sup></td><td>1.02<sup><xref ref-type="table-fn">1</xref></sup></td>
        <td>0.79<sup>2</sup></td><td>0.80<xref ref-type="table-fn">3</xref></td><td>0.82<fn>4</fn></td></tr>
       <tr><td>Units</td><td>10<sup>-6</sup></td><td>10<sup>−16</sup></td><td>m<sup>2</sup></td><td>× 10<sup>9</sup></td></tr>`)).tables[0];
    const [rates, units] = t.candidates;
    expect(rates.source.text).toBe("Model a | 1.02 1 | 0.79 2 | 0.80 3 | 0.82 4");
    expect(rates.cells.slice(1).map(c => c.parsed)).toMatchObject([{ value: 1.02 }, { value: 0.79 }, { value: 0.80 }, { value: 0.82 }]);
    expect(units.source.text).toBe("Units | 10^-6 | 10^−16 | m^2 | × 10^9");
    expect(units.cells.slice(1).map(c => c.parsed.kind)).toEqual(Array(4).fill("text"));
  });

  it("checks swapped percentages against an explicit total and respects rounding", () => {
    const t = grid(table("<tr><th/><th>n (%)</th></tr>", `<tr><td>Total ( <italic>n</italic> )</td><td>397</td></tr>
      <tr><td>A</td><td>191 (51.9)</td></tr><tr><td>B</td><td>206 (48.1)</td></tr>
      <tr><td>C</td><td>1/3 (33.3%)</td></tr><tr><td>D</td><td>1/3 (32%)</td></tr>`)).tables[0];
    expect(t.candidates.map(r => r.flags)).toEqual([[], ["c2:percent-mismatch"], ["c2:percent-mismatch"], [], ["c2:percent-mismatch"]]);
  });

  it("checks complementary percentages against row counts and still flags the printed typo", () => {
    const t = grid(table(`<tr><th rowspan="2"/><th>Not Triaged (N = 3120)</th><th colspan="2">Triaged (N = 3656)</th></tr>
      <tr><th>n (%)</th><th>n (%)</th><th>Ratio</th></tr>`,
      `<tr><td>Carazo</td><td>1062 (54.1)</td><td>900 (45.9)</td><td>Ref</td></tr>
       <tr><td>Chontales</td><td>576 (32.3)</td><td>1210 (67.8)</td><td>1.48</td></tr>
       <tr><td>Provider-collected</td><td>27 (24.1)</td><td>85 (75.9)</td><td>1.40</td></tr>
       <tr><td>Unknown</td><td>74 (91.9)</td><td>12 (14.0)</td><td>0.26</td></tr>
       <tr><td>Rounded</td><td>50 (29.2)</td><td>121 (70.7)</td><td/></tr>
       <tr><td>Swapped</td><td>3 (25.0)</td><td>1 (75.0)</td><td/></tr>
       <tr><td>Explicit</td><td>1/4 (50.0)</td><td>1/2 (50.0)</td><td/></tr>`)).tables[0];
    expect(t.candidates.map(r => r.flags)).toEqual([[], [], [], ["c2:percent-mismatch"], [],
      ["c2:percent-mismatch", "c3:percent-mismatch"], ["c2:percent-mismatch"]]);
    expect(t.candidates[3].source.text).toBe("Unknown | 74 (91.9) | 12 (14.0) | 0.26");
  });

  it("keeps column checks when just one row fits a row denominator", () => {
    const t = grid(table("<tr><th/><th>A (n=100)</th><th>B (n=200)</th></tr>",
      `<tr><td>X</td><td>1 (50%)</td><td>1 (50%)</td></tr>
       <tr><td>Y</td><td>40 (40%)</td><td>120 (60%)</td></tr>`)).tables[0];
    expect(t.candidates.map(r => r.flags)).toEqual([["c2:percent-mismatch", "c3:percent-mismatch"], []]);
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

  it("targets the arm or unit in each column without flattening physical header rows", () => {
    const result = grid(table(`<tr><td rowspan="2">Response</td><td rowspan="2">All (n = 32)</td>
      <td colspan="2">Subtype</td><td colspan="2">Rate per 100,000</td></tr>
      <tr><td>A (n = 2)</td><td>B (n = 30)</td><td>0–9</td><td>10–19</td></tr>`,
      "<tr><td>Events</td><td>12</td><td>1</td><td>11</td><td>0.3</td><td>0.4</td></tr>"));
    const t = result.tables[0];
    expect(t.headers.map(h => [h.row, h.kind])).toEqual([[1, "thead"], [2, "thead"]]);
    expect(t.columns.map(c => c.contextHeaderRow)).toEqual([1, 1, 2, 2, 1, 1]);
    expect(t.columns[2].headerRows).toEqual([1, 2]);
    expect(t.headers[0].text).not.toContain("A (n = 2)");
    expect(formatGrid(result)).toContain("contextHeader r2 (thead) c3,c4");
  });

  it.each([
    ["Age in Years N (%)", "&lt; 55", "55–59"],
    ["National Income Level, No. (% within the national income level)", "Low", "Lower-Middle"],
  ])("prefers the leaf categories under %s and keeps the row-spanning total", (group, a, b) => {
    const t = grid(table(`<tr><th rowspan="2">Parameter</th><th colspan="2">${group}</th><th rowspan="2">Total</th></tr>
      <tr><th>${a}</th><th>${b}</th></tr>`, "<tr><td>Cases</td><td>1</td><td>2</td><td>3</td></tr>")).tables[0];
    expect(t.columns.map(c => c.contextHeaderRow)).toEqual([1, 2, 2, 1]);
    expect(t.columns[1].headerRows).toEqual([1, 2]);
    expect(t.candidates[0].contextHeader.text).toBe(t.headers[1].text);
  });

  it("uses leading all-th rows but never labels a later outcome with the initial heading", () => {
    const result = grid(table("", `<tr><th>Variable</th><th>PFS (n=328)</th></tr>
      <tr><td>A</td><td>3.3</td></tr><tr><th colspan="2">OS (n=328)</th></tr>
      <tr><td>A</td><td>14.9</td></tr>`));
    const t = result.tables[0];
    expect(t.headers).toMatchObject([{ row: 1, kind: "all-th" }]);
    expect(t.columns[1].headerRows).toEqual([1]);
    expect(t.candidates.map(r => r.row)).toEqual([2]);
    expect(t.leads).toMatchObject([{ row: 3, flags: ["later-heading"] }, { row: 4 }]);
    expect(formatGrid(result)).toContain("? OS (n=328)");
  });

  it("checks each CI bound against its own estimate, including equality, without treating IQRs as CIs", () => {
    const t = grid(table(`<tr><th rowspan="2">SIR</th><th colspan="2">95% CI</th><th rowspan="2">Median (IQR)</th></tr>
      <tr><th>Lower</th><th>Upper</th></tr>`,
      `<tr><td>8.38</td><td>7.66</td><td>8.38</td><td>2 (1–2)</td></tr>
       <tr><td>2</td><td>2.1</td><td>3</td><td/></tr>
       <tr><td>2</td><td>1</td><td>3</td><td/></tr>
       <tr><td>2</td><td>1</td><td>1.9</td><td/></tr>
       <tr><td>2</td><td>2</td><td>3</td><td/></tr>`)).tables[0];
    expect(t.candidates.map(r => r.flags)).toEqual([["c3:ci-bound"], ["c2:ci-bound"], [], ["c3:ci-bound"], ["c2:ci-bound"]]);
    expect(t.candidates[0].source.text).toBe("8.38 | 7.66 | 8.38 | 2 (1–2)");
    const inline = grid(table("<tr><th>HR (95% CI)</th></tr>", "<tr><td>0.8 (0.8–1.2)</td></tr>"));
    expect(inline.tables[0].candidates[0].flags).toEqual(["c1:ci-bound"]);
  });

  it("flags suspect OCR even under a damaged heading without repairing the quote", () => {
    const result = grid(table("<tr><th>Cohort</th><th>Median PFS (months) l95%Crlf</th><th>PPoS</th><th>PP</th></tr>",
      `<tr><td>C1</td><td>42 (2.7 - 7.2)</td><td>O.01</td><td>(-)</td></tr>
       <tr><td>C3</td><td>22 (1.1–5.2)</td><td>ose</td><td>069</td></tr>
       <tr><td>B</td><td>0.2 (1-3)</td><td>&gt;0 99</td><td>0-09</td></tr>
       <tr><td>ose</td><td>4.2 (2.7 - 7.2)</td><td>&gt;0.99</td><td>0.01</td></tr>`, "Extended Data Table 3"));
    // The inline header is verifiable even when the printed values merit review.
    const rows = result.tables[0].candidates;
    expect(rows[0].contextHeader.location).toBe("Extended Data Table 3");
    expect(rows.map(r => r.flags)).toEqual([
      ["c2:ocr-bound", "c3:ocr-token"], ["c2:ocr-bound", "c3:ocr-token", "c4:ocr-token"],
      ["c2:ocr-bound", "c3:ocr-token", "c4:ocr-token"], [],
    ]);
    expect(rows[0].cells[2].parsed.kind).toBe("text");
    expect(formatGrid(result)).toContain("C1 | 42 (2.7 - 7.2) | O.01 | (-)");
  });

  it("keeps OCR warnings separate from equality, ranges, IQRs, decimal commas and ordinary labels", () => {
    const t = grid(table("<tr><th>ID</th><th>Median (IQR)</th><th>Range</th><th>Estimate</th><th>Other</th></tr>",
      `<tr><td>WHO.01</td><td>2 (3–5)</td><td>10 (1–3)</td><td>2 (1–2)</td><td>12 (3,4)</td></tr>
       <tr><td>069</td><td/><td/><td>2 (3–1)</td><td>&lt;O.01</td></tr>`)).tables[0];
    expect(t.candidates.map(r => r.flags)).toEqual([[], ["c4:reversed-bounds", "c5:ocr-token"]]);
  });

  it("checks totals before or after subgroups, ignoring other column groups and legitimate rate differences", () => {
    const head = `<tr><th colspan="3">Cases</th><th rowspan="2">Other</th></tr>
      <tr><th>Total</th><th>Males</th><th>Females</th></tr>`;
    const body = `<tr><td>87</td><td>360</td><td>114</td><td>500</td></tr>
      <tr><td>87</td><td>80</td><td>90</td><td>500</td></tr>
      <tr><td>87</td><td>80</td><td>7</td><td>500</td></tr>`;
    const totals = (s: string) => grid(table(s, body)).tables[0].candidates.map(r => r.flags);
    expect(totals(head)).toEqual([["c1:total-below-subgroup"], ["c1:total-below-subgroup"], []]);
    expect(totals(head.replace("Cases", "Rate per 100,000"))).toEqual([["c1:total-below-subgroup"], [], []]);
    const last = grid(table("<tr><th>A</th><th>B</th><th>Total</th></tr>", "<tr><td>12</td><td>2</td><td>11</td></tr>"));
    expect(last.tables[0].candidates[0].flags).toContain("c3:total-below-subgroup");
  });

  it("keeps registry Total (%) columns separate from raw case counts", () => {
    const head = "<tr><th>Site</th><th>Males</th><th>Females</th><th>Total (%)</th></tr>";
    const body = "<tr><td>A</td><td>120</td><td>40</td><td>8</td></tr>";
    expect(grid(table(head, body)).tables[0].candidates[0].flags).toEqual([]);
    expect(grid(table(head.replace(" (%)", ""), body)).tables[0].candidates[0].flags)
      .toEqual(["c4:total-below-subgroup", "c4:check-total"]);
  });

  it("checks each marked footer paragraph as a footnote and refuses ambiguous locations", async () => {
    const markup = table("<tr><th>Events</th></tr>", "<tr><td>5</td></tr>", "Table 3")
      .replace("<fn><p>a Note</p></fn>", "<p><sup>b</sup>Pooled terms.</p><p><sup>c</sup>Events in 5 (8%) patients.</p>");
    const result = grid(markup), t = result.tables[0];
    expect(t.footnoteCandidates).toEqual([
      { location: "Table 3 footnote b", text: "bPooled terms." },
      { location: "Table 3 footnote c", text: "cEvents in 5 (8%) patients." },
    ]);
    expect(formatGrid(result)).toContain("Table 3 footnote c: cEvents");
    expect(formatGrid(result).match(/Pooled terms/g)).toHaveLength(1);
    const rows = t.footnoteCandidates.map((span, i) => ({ id: "note-" + i,
      source: { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", ...span } }));
    const checks = await verifyPaper("123", rows, async () => new Response(article(markup)));
    expect(checks.map(c => c.status)).toEqual(["matched-footnote", "matched-footnote"]);
    for (const bad of [markup + markup, markup.replace("Table 3", "Table S3")]) {
      const ambiguous = grid(bad);
      expect(ambiguous.tables[0].footnoteCandidates).toEqual([]);
      expect(ambiguous.tables[0].headers).toEqual([]);
      expect(formatGrid(ambiguous)).toContain("? footnote cEvents");
    }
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
