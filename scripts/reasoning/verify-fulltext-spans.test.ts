import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { MissingToolError, describeNonZip, docxText, markerRange, readZip, requireTool, safeEntryPath,
  type PdfText, type TextMode } from "./supplements";
import { checkedArticle, loadPapers, supplementTableAudit, verifyPaper } from "./verify-fulltext-spans";

/** A ZIP built in memory, stored or deflated, so no fixture file or zip tool is needed. */
function zip(files: Record<string, string | Buffer>, deflate = false) {
  const parts: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content), body = deflate ? deflateRawSync(data) : data, path = Buffer.from(name);
    const local = Buffer.alloc(30), entry = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(deflate ? 8 : 0, 8);
    local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(path.length, 26);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(0x800, 8); entry.writeUInt16LE(deflate ? 8 : 0, 10);
    entry.writeUInt32LE(crc32(data), 16); entry.writeUInt32LE(body.length, 20); entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(path.length, 28); entry.writeUInt32LE(offset, 42);
    parts.push(local, path, body);
    central.push(entry, path);
    offset += 30 + path.length + body.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

const article = `<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
  <article-id pub-id-type="pmc">456</article-id></article-meta></front>
  <body><p>Results &amp; harms: 12 vs 21.</p><fig><caption>Survival</caption></fig>
  <supplementary-material xmlns:xlink="http://www.w3.org/1999/xlink"><label>Data Supplement</label>
  <media xlink:href="appendix.pdf"/></supplementary-material></body></article>`;
const source = { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/" };
const filler = "Supplementary appendix to the trial report, with methods, tables and figures not printed in the article. ";
// What pdftotext prints for the fake PDF: page 2 holds Table S4, page 3 is image-only (a caption and nothing else).
const pdfPages: Record<TextMode, string[]> = {
  layout: [filler, `${filler}\nTable S4. Safety summary\n Any AE,a No. (%)    299 (>99)   159 (53)\n Rash   43 (14)   4 (1)`,
    "Figure S2. Overall survival 0.54 (0.33-0.88)"],
  default: [filler, `${filler}\nTable S4. Safety summary\nAny AE,a No. (%)\n299 (>99)\n159 (53)\nRash\n43 (14)\n4 (1)\nDefault-mode only line 7`,
    "Figure S2. Overall survival 0.54 (0.33-0.88)"],
};
const pdfText: PdfText = (path, mode) => (path.endsWith("appendix.pdf") ? pdfPages[mode] : []);

function served(supplement: Buffer | string, urls: string[] = []) {
  return async (url: string) => {
    urls.push(url);
    if (!url.includes("/supplementaryFiles")) return new Response(article);
    return typeof supplement === "string" ? new Response(supplement, { headers: { "content-type": "application/xml" } })
      : new Response(new Uint8Array(supplement), { headers: { "content-type": "application/zip" } });
  };
}
const spans = (rows: [string, string][]) => rows.map(([location, text], i) => ({ id: "r" + i, source: { ...source, location, text } }));
const NOT_OA = `<?xml version="1.0"?><ns4:errorBean xmlns:ns4="http://webservice.cdb.ebi.ac.uk/"><errCode>0</errCode>` +
  "<errMsg>Article with id PMC456 is not open access one</errMsg></ns4:errorBean>";

it("replays old whole rows only at real marker boundaries and verifies new quotations", async () => {
  const xml = article.replace("</body>", `<table-wrap><label>Table 3</label><table>
    <thead><tr><th>RR<sup>a</sup></th><th>Arm</th></tr></thead>
    <tr><td>1.02<sup><xref ref-type="table-fn">1</xref></sup></td><td>0.79<sup>2</sup></td></tr>
    <tr><td>10<sup>-6</sup></td><td>m<sup>2</sup></td></tr>
    <tr><td>Other</td><td>1.02 3</td></tr></table></table-wrap></body>`);
  const rows = spans([
    ["Table 3", "1.02 1 | 0.79 2"], ["Table 3", "1.021 | 0.792"],
    ["Table 3", "10^-6 | m^2"], ["Table 3", "10-6 | m2"],
    ["Table 3", "1.021 | 0.793"], ["Table 3", "Other | 1.023"],
    ["Table 3", "1.021"], ["Table 2", "1.021 | 0.792"],
  ]);
  const checks = await verifyPaper("123", rows.map((row, i) => i > 1 ? row : {
    ...row, contextHeader: { location: "Table 3", text: i ? "RRa | Arm" : "RR a | Arm" },
  }), async () => new Response(xml), false);
  expect(checks.map(c => c.status)).toEqual([...Array(6).fill("matched-table"), ...Array(4).fill("mismatch")]);
});

// pagesOf memoizes by path, so every audit fixture needs its own.
let audits = 0;

describe("supplement spans", () => {
  it("uses the base caption only when a panel has no exact label in the same figure series", async () => {
    const xml = article.replace("</body>", `
      <fig><label>Figure 1</label><caption><p>Shared estimate 42%.</p></caption></fig>
      <fig><label>Fig. 1a</label><caption><p>Panel estimate 36%.</p></caption></fig>
      <fig><label>Figure 1b</label><graphic/></fig>
      <fig><label>Extended Data Fig. 4</label><caption><p>Extended estimate 17%.</p></caption></fig></body>`);
    const checks = await verifyPaper("123", spans([
      ["Figure 1d caption", "Shared estimate 42%."],
      ["Extended Data Fig. 4b caption", "Extended estimate 17%."],
      ["Figure 1A caption", "Panel estimate 36%."],
      ["Figure 1a caption", "Shared estimate 42%."],
      ["Figure 1b caption", "Shared estimate 42%."],
      ["Figure 1d caption", "Panel estimate 36%."],
      ["Figure 4b caption", "Extended estimate 17%."],
      ["Extended Data Fig. 1d caption", "Shared estimate 42%."],
      ["Figure 1d caption", "12 vs 21"],
    ]), async () => new Response(xml), false);
    expect(checks.slice(0, 3).map(c => c.status)).toEqual(Array(3).fill("matched-figure-caption"));
    for (const check of checks.slice(3)) expect(check.status, check.location).toBe("in-figure");
  });

  it("checks inline supplementary figure captions before sending unmatched spans to the appendix", async () => {
    const xml = article.replace("</body>", `
      <fig><label>Figure 2</label><caption><p>Main estimate.</p></caption></fig>
      <fig><label>Figure S2</label><caption><p>Shared estimate.</p></caption></fig>
      <fig><label>Figure S2B</label><graphic/></fig>
      <fig><label>Supplementary Figure 4</label><caption><p>Other estimate.</p></caption></fig>
      <supplementary-material><fig><label>Figure S9</label><caption>External estimate.</caption></fig></supplementary-material>
      </body>`);
    const checks = await verifyPaper("123", spans([
      ["Figure S2A", "Shared estimate."],
      ["Fig. S2a caption", "Shared estimate."],
      ["Supplementary Figure 2A", "Shared estimate."],
      ["Figure S4A", "Other estimate."],
      ["Figure S2B", "Shared estimate."],
      ["Figure S2A", "Main estimate."],
      ["Figure S9", "External estimate."],
      ["Figure S9", "Shared estimate."],
      ["Supplementary Table S1", "Shared estimate."],
      ["Supplementary Table S1, see Figure S2", "Shared estimate."],
    ]), async () => new Response(xml), false);
    for (const check of checks.slice(0, 4)) expect(check.status, check.location).toBe("matched-figure-caption");
    for (const check of checks.slice(4)) expect(check.status, check.location).toBe("in-supplementary-appendix");
  });

  it("keeps literal pipes inside whole cells of one JATS row", async () => {
    const xml = article.replace("</body>", `
      <table-wrap><label>Extended Data Table 3</label><table>
        <tr><td>Germ Cell Tumor | Mixed Germ Cell Tumor (142)</td><td>2.47</td><td>0.60</td>
          <td>4.12</td><td>11.84</td><td>3.76E−05</td></tr>
        <tr><td>Other</td><td>3.75</td></tr>
      </table></table-wrap></body>`);
    const label = "Germ Cell Tumor | Mixed Germ Cell Tumor (142)";
    const row = label + " | 2.47 | 0.60 | 4.12 | 11.84 | 3.76E-05";
    const checks = await verifyPaper("123", spans([
      ["Extended Data Table 3", row],
      ["Extended Data Table 3", label + " | 2.47"],
      ["Extended Data Table 3", "Mixed Germ Cell Tumor (142) | 2.47"],
      ["Extended Data Table 3", label + " | 2.4"],
      ["Extended Data Table 3", label + " | 0.60 | 2.47"],
      ["Extended Data Table 3", row + " | Other"],
      ["Extended Data Table 4", row],
    ]), async () => new Response(xml), false);
    expect(checks.slice(0, 2).map(c => c.status)).toEqual(["matched-table", "matched-table"]);
    for (const check of checks.slice(2)) expect(check.status, check.location).toBe("in-supplementary-appendix");
  });

  it("checks the named inline Extended Data table before looking for an appendix", async () => {
    const xml = article.replace("</body>", `
      <table-wrap><label>Table 3</label><table><tr><td>Arm</td><td>10</td></tr></table></table-wrap>
      <table-wrap><label>Extended Data Table 3.</label><table><tr><td>Arm</td><td>12</td></tr></table>
        <table-wrap-foot><fn>Only evaluable patients.</fn></table-wrap-foot></table-wrap>
      <table-wrap><label>Extended Data Table 4</label><table><tr><td>Arm</td><td>14</td></tr></table></table-wrap>
      <table-wrap><table><tr><td>Arm</td><td>16</td></tr></table></table-wrap></body>`);
    const checks = await verifyPaper("123", spans([
      ["Extended Data Table 3, cohort A", "Arm | 12"],
      ["Results, Extended Data Table 4", "Arm 14"],
      ["Extended Data Table 3, footnote", "Only evaluable patients."],
      ["Table 3", "Arm | 12"],
      ["Extended Data Table 3", "Arm | 10"],
      ["Results, Extended Data Table 3", "Arm | 14"],
      ["Extended Data Table 3", "Arm | 16"],
      ["Extended Data Table 5", "Arm | 12"],
      ["Extended Data Table 3", "12 vs 21"],
      ["Supplementary Table S1", "Arm | 12"],
      ["Appendix", "12 vs 21"],
    ]), async () => new Response(xml), false);
    expect(checks.slice(0, 4).map(c => c.status)).toEqual(["matched-table", "matched-table", "matched-footnote", "mismatch"]);
    for (const check of checks.slice(4)) expect(check.status, check.location).toBe("in-supplementary-appendix");
  });

  it("verifies an appendix span against the supplement's text layer, naming the file and PDF page", async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-supp-test-"));
    const urls: string[] = [];
    const rows: [string, string, string][] = [
      ["Data Supplement, Table S4, page 9", "Any AE,a No. (%) 299 (>99) 159 (53)", "matched-supplement"],
      ["Data Supplement, Table S4", "Rash | 43 (14) | 4 (1)", "matched-supplement"],
      ["Supplementary Table S4", "Default-mode only line 7", "matched-supplement"],
      ["Data Supplement, Table S4", "Any AE,a No. (%) 299 (>99) 159 (54)", "in-supplementary-appendix"],
      ["Data Supplement, Table S4", "Any AE,a No. (%) 299 (>99) 159 (5", "in-supplementary-appendix"],
      ["Data Supplement, Table S4", "Rash | 4 (1) | 43 (14)", "in-supplementary-appendix"],
      // The words sit on an image-only page, whose text layer verifies nothing.
      ["Supplementary Figure S2", "Overall survival 0.54 (0.33-0.88)", "in-supplementary-appendix"],
      ["Figure 1", "Survival 0.54", "in-figure"],
      ["Results", "Results & harms: 12 vs 21", "matched-body"],
    ];
    const checks = await verifyPaper("123", spans(rows.map(([l, t]) => [l, t])),
      served(zip({ "appendix.pdf": "%PDF-1.4 not parsed here", "fig1.jpg": "x" }, true), urls), { cacheDir, pdfText });
    expect(checks.map(c => c.status)).toEqual(rows.map(([, , status]) => status));
    expect(checks[0].supplement).toEqual({ file: "appendix.pdf", page: 2, mode: "layout" });
    expect(checks[2].supplement).toEqual({ file: "appendix.pdf", page: 2, mode: "default" });
    expect(checks[3]).toMatchObject({ supplement: undefined, reason: "supplement: not in any text layer of 2 file(s)",
      supplements: [{ label: "Data Supplement", href: "appendix.pdf" }] });
    // One article request and one supplement request, however many spans need them.
    expect(urls.filter(u => u.includes("/supplementaryFiles"))).toEqual(["https://www.ebi.ac.uk/europepmc/webservices/rest/PMC456/supplementaryFiles"]);
    expect(urls).toHaveLength(2);

    // The second run reads the cache and never asks Europe PMC for the ZIP again.
    const again = await verifyPaper("123", spans([rows[0].slice(0, 2) as [string, string]]), async url => {
      if (url.includes("/supplementaryFiles")) throw new Error("fetched twice");
      return new Response(article);
    }, { cacheDir, pdfText });
    expect(again[0].status).toBe("matched-supplement");
    expect(readdirSync(join(cacheDir, "PMC456", "files")).sort()).toEqual(["appendix.pdf", "fig1.jpg"]);
  });

  it("audits every matching supplement row without changing first-match or strict status", async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-captions-"));
    const pages = [
      [filler, "Table 3: Sensitivity", "Factor    HR", "Perforation    0.76", "Age    0.80",
        "Table 5: Sensitivity", "Factor    HR", "Perforation    0.19", "Age    0.80"].join("\n"),
      [filler, "Supplementary Table S6. Survival", "Perforation    0.76"].join("\n"),
    ];
    const checks = await verifyPaper("123", spans([
      ["Appendix, Table 5", "Perforation | 0.76"],
      ["Appendix, Table 5", "Perforation | 0.19"],
      ["Appendix, Table 5", "Age | 0.80"],
      ["Appendix, Table S6", "Perforation | 0.76"],
      ["Appendix, Table 5", "Perforation | 0.7"],
    ]), served(zip({ "a.pdf": "%PDF" })), { cacheDir, pdfText: () => pages });
    expect(checks.map(c => c.status)).toEqual([...Array(4).fill("matched-supplement"), "in-supplementary-appendix"]);
    expect(checks.map(c => c.tableAudit?.status)).toEqual(["wrong-table", "right-table", "right-table", "right-table", "unresolved"]);
    expect(checks[0].tableAudit).toEqual({ status: "wrong-table", cited: "Table 5", found: [
      { file: "a.pdf", page: 1, table: "Table 3" }, { file: "a.pdf", page: 2, table: "Table S6" },
    ] });
    expect(checks[3].supplement).toEqual({ file: "a.pdf", page: 1, mode: "layout" });
  });

  it("compares only table identifiers, even when a source conflict explains the caption", async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-caption-conflict-"));
    const caption = "Table 3: Local control. The model provides adjusted estimates.";
    const page = [filler, caption, "Age    0.76", "Table 5: Local control", "Age    0.19"].join("\n");
    const rows = spans([["Appendix, Table 3", "Age | 0.76"], ["Appendix, Table 5", "Age | 0.76"]])
      .map(row => ({ ...row, endpoint: "Disease-free survival", sourceConflict: { location: "Table 3", text: caption } }));
    const checks = await verifyPaper("123", rows, served(zip({ "models.pdf": "%PDF" })), { cacheDir, pdfText: () => [page] });
    expect(checks.map(c => c.tableAudit?.status)).toEqual(["right-table", "wrong-table"]);
  });

  it("leaves ambiguous, continued, image-only and bottom-captioned rows unresolved", async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-caption-gaps-"));
    const pages = [
      "eTable 1. Models\nAge    0.77",
      "Stage    0.78", // continuation without a repeated caption
      "eTable 1 (continued)\nWeight    0.79",
      "Table of contents\neTable 1. Models .... 4\nHeight    0.80",
      "See Table 5 for the results.\nSmoking    0.81",
      "Table 5 shows the results.\nGrade    0.82",
      "Sex    0.83\nTable 1: First model\nBMI    0.84\nTable 2: Second model",
      "Table 1. Model\nAge    0.77", // a resolved copy cannot rule out the continuation
      "Age    0.77",
    ].map(page => filler.repeat(2) + "\n" + page);
    pages.push("Table 1. Scan\nScan    0.85");
    const quotes = ["Stage | 0.78", "Weight | 0.79", "Height | 0.80", "Smoking | 0.81", "Grade | 0.82",
      "Sex | 0.83", "BMI | 0.84", "Age | 0.77", "Scan | 0.85"];
    const checks = await verifyPaper("123", spans(quotes.map(text => ["eTable 2", text])),
      served(zip({ "a.pdf": "%PDF" })), { cacheDir, pdfText: () => pages });
    expect(checks.map(c => c.tableAudit?.status)).toEqual(quotes.map(() => "unresolved"));
    expect(checks.map(c => c.tableAudit?.reason)).toEqual(quotes.map(() => expect.stringMatching(/^unchecked/)));
    expect(checks[0].tableAudit?.reason).toContain("no preceding table caption");
    expect(checks[1].tableAudit?.reason).toContain("continued table");
    expect(checks.at(-1)?.status).toBe("in-supplementary-appendix");
    expect(checks.at(-2)?.tableAudit?.found[0].table).toBe("eTable 1");
  });

  const audit = (pages: string[], location: string, text = "Age | 0.77") => supplementTableAudit(location, text,
    { pmcid: "PMC456", dir: "", cached: true, files: [{ name: "a.pdf", path: "audit-" + ++audits, type: "pdf" }] },
    () => pages);
  const captioned = (caption: string, row = "Age    0.77") => [filler, caption, row].join("\n");

  it("treats long supplement wording and an S label as one table, in both directions", () => {
    for (const wording of ["Supplementary", "Supplemental", "Suppl.", "Supp.", "Appendix", "Online"]) {
      expect(audit([captioned("Table S4. Models")], `${wording} Table 4, a_MOESM1_ESM.docx page 1`))
        .toMatchObject({ status: "right-table", cited: "Table 4" });
    }
    expect(audit([captioned("Table S4. Models")], "Supplementary appendix, mmc1.pdf, Table 4")?.status).toBe("right-table");
    expect(audit([captioned("Table S4. Models")], "Table 4 (Data Supplement)")?.status).toBe("right-table");
    expect(audit([captioned("Supplementary Table 4. Models")], "Table S4")?.status).toBe("right-table");
    expect(audit([captioned("Table S5. Models")], "Supplementary Table 4")?.status).toBe("wrong-table");
  });

  it("does not guess when the supplement prints both a plain and an S caption", () => {
    const other = captioned("Table 4. Baseline", "Sex    0.50");
    for (const pages of [[captioned("Table S4. Models"), other], [captioned("Table 4. Models"), captioned("Table S4. Other", "Sex    0.50")]]) {
      expect(audit(pages, "Supplementary Table 4")).toMatchObject({ status: "unresolved",
        reason: "unchecked — supplement prints both Table 4 and Table S4" });
    }
    expect(audit([captioned("Supplementary Table 4. Models"), other], "Table S4")).toMatchObject({ status: "unresolved",
      reason: "unchecked — supplement prints both Table 4 and Supplementary Table 4" });
    // Exact labels stay distinct, and a row under neither is still wrong.
    expect(audit([captioned("Table S4. Models"), other], "Table S4")?.status).toBe("right-table");
    expect(audit([captioned("Table 7. Models"), other, captioned("Table S4. Other", "Sex    0.50")], "Supplementary Table 4")?.status)
      .toBe("wrong-table");
  });

  it("does not count a table of contents as a second set of captions", () => {
    const contents = [filler, "Table of contents", "Supplementary Table S4. Models.", "Supplementary Table S5. Other."].join("\n");
    expect(audit([contents, captioned("Table 4. Models")], "Supplementary Table 4")?.status).toBe("right-table");
    expect(audit([filler + "\nTable 4. Models ........ 2", captioned("Table S4. Models")], "Supplementary Table 4")?.status)
      .toBe("right-table");
  });

  it("never silently matches a plain Table 4 to Table S4 or eTable 4", () => {
    expect(audit([captioned("Table S4. Models")], "Table 4")?.status).toBe("wrong-table");
    expect(audit([captioned("Table S4. Models")], "Extended Data Table 4")?.status).toBe("wrong-table");
    expect(audit([captioned("Table S4. Models")], "Table 4, dietary supplements")?.status).toBe("wrong-table");
    expect(audit([captioned("eTable 4. Models")], "Supplementary Table 4")?.status).toBe("wrong-table");
    expect(audit([captioned("Table 4. Models")], "Table S4")?.status).toBe("wrong-table");
  });

  it("reads lettered, sub-numbered and repeated labels", () => {
    for (const [caption, location, cited] of [
      ["Table A3. Models", "Appendix Table A3", "Table A3"],
      ["Table S2.1. Models", "Supplementary Table S2.1, 41591_2024_3141_MOESM1_ESM.pdf PDF page 3", "Table S2.1"],
      ["Table S2.1. Models", "Supplementary Table 2.1", "Table 2.1"],
      ["Table S2. Models", "Supplementary Table S2, data.zip/E3201-Table S2. Total score..docx, arm A", "Table S2"],
      ["Table S2. Models", "Supplementary Table 2, data.zip/Table S2.docx", "Table 2"],
      ["Table S2. Models", "Supplementary Table 2, listed there as Appendix Table S2", "Table S2"],
    ]) expect(audit([captioned(caption)], location)).toMatchObject({ status: "right-table", cited });
    expect(audit([captioned("Table S2.2. Models")], "Supplementary Table S2.1")?.status).toBe("wrong-table");
    expect(audit([captioned("Table A3. Models")], "Appendix Table 3")).toMatchObject({ status: "unresolved",
      reason: "unchecked — caption prints Table A3, location cites Table 3" });
  });

  it("gives a reason for every supplement table label it cannot read", () => {
    for (const [location, reason] of [
      ["Supplementary appendix, BFI tables", "no readable table number in location"],
      ["Supplementary Table II", "no readable table number in location"],
      ["Supplementary Table S-1", "no readable table number in location"],
      ["Appendix Tables A3 and A4", "several tables cited"],
      ["Supplementary Table S1-S3", "several tables cited"],
      ["Supplementary Table A2-1, res.pdf, page 1", "hyphenated table label, which could be a range"],
      ["Supplementary Table 1 and main Table S2", "several different table labels cited"],
      ["Table 2 and Supplementary Table S2", "several different table labels cited"],
    ]) expect(audit([captioned("Table S1. Models")], location)).toEqual({ status: "unresolved", found: [], reason: "unchecked — " + reason });
    for (const location of ["Supplementary Figure 2", "Supplementary appendix, stable disease", "Appendix, acceptable safety"])
      expect(audit([captioned("Table S1. Models")], location)).toBeUndefined();
    expect(supplementTableAudit("Supplementary Table 1", "Age | 0.77")?.reason).toBe("unchecked — no supplement to read");
  });

  it("places a wrapped quotation under one caption, and skips an author running head", () => {
    const running = [filler, "Rosenberg et al.                    1", "Table S4. Models", "Age    0.77"].join("\n");
    expect(audit([running], "Table S4")?.status).toBe("right-table");
    // The same line is data when its number is not this page's.
    expect(audit([running.replace("  1\n", "  7\n")], "Table S4")?.reason).toBe("unchecked — possible bottom caption or list");
    const wrapped = captioned("Table S4. Models", "Standard    1.14 (1.04, 1.25)\n care");
    expect(audit([wrapped], "Table S4", "Standard  1.14 (1.04, 1.25)\n care")?.status).toBe("right-table");
    const crossing = captioned("Table S4. Models", "Standard    1.14\nTable S5. More\n care");
    expect(audit([crossing], "Table S4", "Standard 1.14 Table S5. More care")?.reason).toBe("unchecked — no single aligned row");
  });

  it("reads a DOCX supplement from its own XML, a merged cell once", async () => {
    const document = `<w:document><w:body><w:p><w:r><w:t>Table S2. Overall survival</w:t></w:r></w:p>
      <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Hazard ratio</w:t></w:r></w:p></w:tc>
      <w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr><w:p><w:r><w:t xml:space="preserve">0.91 (0.56 </w:t></w:r>
      <w:r><w:t>– 1.48) p=0.69</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
      <w:p><w:r><w:t>Nelarabine &amp; control; ${filler}</w:t></w:r></w:p></w:body></w:document>`;
    const docx = zip({ "[Content_Types].xml": "<Types/>", "word/document.xml": document }, true);
    expect(docxText(docx)).toBe("Table S2. Overall survival\nHazard ratio\t0.91 (0.56 – 1.48) p=0.69\n" +
      `Nelarabine & control; ${filler.trim()}\n`);
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-supp-test-"));
    const checks = await verifyPaper("123", spans([["Appendix, Table S2", "Hazard ratio | 0.91 (0.56 - 1.48) p=0.69"],
      ["Appendix, Table S2", "Hazard ratio 0.91 (0.56 - 1.48) p=0.69 0.91"]]),
    served(zip({ "suppl/appendix.docx": docx })), { cacheDir, pdfText });
    expect(checks.map(c => c.status)).toEqual(["matched-supplement", "in-supplementary-appendix"]);
    expect(checks[0].tableAudit?.status).toBe("right-table");
    expect(checks[0].supplement).toEqual({ file: "suppl/appendix.docx", page: 1, mode: "layout" });
  });

  it("says plainly when Europe PMC sends its not-open-access error bean, and caches nothing", async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-supp-test-"));
    const checks = await verifyPaper("123", spans([["Appendix 1", "Rash | 43 (14) | 4 (1)"]]), served(NOT_OA), { cacheDir, pdfText });
    expect(checks[0].status).toBe("in-supplementary-appendix");
    expect(checks[0].reason).toMatch(/^supplement: not open access: .*"Article with id PMC456 is not open access one"/);
    expect(existsSync(join(cacheDir, "PMC456"))).toBe(false);
    expect(describeNonZip(Buffer.from("<ns4:errorBean><errCode>0</errCode></ns4:errorBean>"), 200)).toMatch(/error bean with no message/);
    expect(describeNonZip(Buffer.from("<html>Error 500</html>"), 500)).toMatch(/HTTP 500 .* not a ZIP/);
  });

  it("leaves appendix spans as leads when the supplement step is off or the fetch fails", async () => {
    const urls: string[] = [];
    const off = await verifyPaper("123", spans([["Appendix 1", "Rash | 43 (14) | 4 (1)"]]), served(zip({}), urls), false);
    expect(off[0]).toMatchObject({ status: "in-supplementary-appendix", reason: undefined });
    expect(urls).toHaveLength(1);
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-supp-test-"));
    const down = await verifyPaper("123", spans([["Appendix 1", "Rash | 43 (14) | 4 (1)"]]), async url =>
      (url.includes("/supplementaryFiles") ? new Response("", { status: 503 }) : new Response(article)), { cacheDir, pdfText });
    expect(down[0]).toMatchObject({ status: "in-supplementary-appendix", reason: expect.stringMatching(/HTTP 503/) });
  });

  it("stops with the missing tool's name rather than calling a supplement unreadable", async () => {
    expect(() => requireTool("onco-no-such-tool", ["-v"], "install it")).toThrow(MissingToolError);
    expect(() => requireTool("onco-no-such-tool", ["-v"], "install it")).toThrow("onco-no-such-tool is not installed (install it)");
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-supp-test-"));
    const missing: PdfText = () => { throw new MissingToolError("pdftotext is not installed (poppler)"); };
    await expect(verifyPaper("123", spans([["Appendix 1", "Rash"]]), served(zip({ "appendix.pdf": "%PDF" })),
      { cacheDir, pdfText: missing })).rejects.toThrow("pdftotext is not installed");
  });

  it("unpacks only paths inside its own directory and checks every entry", () => {
    const root = mkdtempSync(join(tmpdir(), "onco-supp-test-"));
    expect(safeEntryPath(root, "suppl/a.pdf")).toBe(join(root, "suppl", "a.pdf"));
    for (const bad of ["../a.pdf", "x/../../a.pdf", "/etc/passwd", "C:/a.pdf", "..\\a.pdf", "__MACOSX/._a.pdf", ""]) {
      expect(safeEntryPath(root, bad), bad).toBeUndefined();
    }
    const archive = zip({ "a.txt": "hello", "b/c.txt": "deflated ".repeat(20) }, true);
    expect(readZip(archive).map(e => [e.name, e.data.toString()])).toEqual([["a.txt", "hello"], ["b/c.txt", "deflated ".repeat(20)]]);
    const corrupt = Buffer.from(archive);
    corrupt[30 + "a.txt".length + 1] ^= 0xff;
    expect(() => readZip(corrupt)).toThrow();
    expect(() => readZip(Buffer.from("not a zip at all, just some text"))).toThrow("not a ZIP");
  });

  it("converts PDF pages counted from 1 to marker's 0-based range", () => {
    expect(markerRange("9")).toBe("8");
    expect(markerRange("9-11,3")).toBe("8-10,2");
    for (const bad of ["0", "5-3", "a", "1-"]) expect(() => markerRange(bad), bad).toThrow("Bad page range");
  });
});

describe("PMC archive fallback", () => {
  it("discovers the newest matching version and independently checks a body span", async () => {
    const urls: string[] = [];
    const [check] = await verifyPaper("123", [{ id: "row", source: { ...source, text: "12 vs 21" } }], async url => {
      urls.push(url);
      if (url.includes("list-type")) return new Response("<Prefix>PMC456.2/</Prefix><Prefix>PMC456.10/</Prefix><Prefix>PMC999.12/</Prefix>");
      if (url.endsWith(".xml")) return new Response(article);
      return new Response("<article><front/></article>");
    });
    expect(urls.at(-1)).toBe("https://pmc-oa-opendata.s3.amazonaws.com/PMC456.10/PMC456.10.xml");
    expect(check.status).toBe("matched-body");
    expect(check.sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects wrong-paper responses and repairs a stale digest cache before reuse", async () => {
    const { xmlFor } = await import("./fulltext-digest");
    const cache = mkdtempSync(join(tmpdir(), "onco-body-"));
    writeFileSync(join(cache, "PMC456.xml"), article.replace("123", "789"));
    await expect(xmlFor("123", "PMC456", false, cache, async () => new Response(article.replace("123", "789"))))
      .rejects.toThrow("unconfirmed article identity");
    const first = await xmlFor("123", "PMC456", false, cache, async () => new Response(article));
    const second = await xmlFor("123", "PMC456", false, cache, async () => { throw new Error("unexpected network request"); });
    expect(second.sha256).toBe(first.sha256);
    expect(second.cached).toBe(true);
  });
});

describe("screening alternatives", () => {
  it("keeps only free HTML and PDF leads from the requested PubMed record", async () => {
    const { sourceLeads, hasCoverDoi } = await import("./fulltext-digest");
    const free = { site: "archive", url: "https://example.org/p.pdf", documentStyle: "pdf", availabilityCode: "F" };
    const record = { source: "MED", pmid: "123", fullTextUrlList: { fullTextUrl: [free, free,
      { ...free, availabilityCode: "S", url: "https://example.org/pay" }, { ...free, url: "file:///local" }] } };
    expect(sourceLeads("123", [record]).leads).toEqual([{ url: free.url, site: "archive", format: "pdf", access: "F" }]);
    expect(sourceLeads("789", [record]).resolved).toBe(false);
    expect(hasCoverDoi("doi:10.1234/Paper.1.", "10.1234/paper.1")).toBe(true);
    expect(hasCoverDoi("doi:10.1234/Paper.12", "10.1234/paper.1")).toBe(false);
  });

  it("fails a strict audit when a requested paper has no full-text rows", async () => {
    const { selectPapers } = await import("./verify-fulltext-spans");
    expect(() => selectPapers([["123", []]], ["--pmid", "123,456", "--strict"])).toThrow("every requested PMID");
    expect(() => selectPapers([], ["--strict"])).toThrow("every requested PMID");
  });
});

describe("versioned archive supplements", () => {
  it("checks PDFs in publisher ZIPs from the versioned manifest and from cached Europe PMC bundles", async () => {
    const { supplementFiles } = await import("./supplements");
    const { findInSupplement } = await import("./verify-fulltext-spans");
    const publisher = zip({
      "tables/appendix.pdf": "%PDF-1.4 synthetic",
      "../outside.pdf": "%PDF-1.4 unsafe",
      "invalid.pdf": "no text",
      "nested.zip": zip({ "hidden.pdf": "%PDF-1.4 nested" }),
    }, true);
    for (const versioned of [true, false]) {
      const cacheDir = mkdtempSync(join(tmpdir(), "onco-publisher-"));
      const archive = versioned ? { version: "PMC456.2", hrefs: ["data.zip"] } : undefined;
      const body = versioned ? publisher : zip({ "data.zip": publisher });
      const request = async () => new Response(new Uint8Array(body));
      const supp = await supplementFiles("PMC456", { cacheDir, archive, request });
      const file = "data.zip/tables/appendix.pdf";
      expect(supp.files.map(f => f.name)).toEqual([file]);
      expect(findInSupplement("Rash | 43 (14) | 4 (1)", supp, (_, mode) => pdfPages[mode]))
        .toEqual({ file, page: 2, mode: "layout" });
      const cached = await supplementFiles("PMC456", { cacheDir, archive, request: async () => { throw Error("unexpected fetch"); } });
      expect(cached.files).toEqual(supp.files);
    }
  });

  it("keeps corrupt archives and ambiguous paths out of quote matching", async () => {
    const { supplementFiles } = await import("./supplements");
    const bundle = zip({
      "bad.zip": "invalid",
      "duplicate.zip": zip({ "a.pdf": "%PDF-1.4 a", "./a.pdf": "%PDF-1.4 b" }),
      "ok.pdf": "%PDF-1.4 sibling",
    });
    const supp = await supplementFiles("PMC456", { cacheDir: mkdtempSync(join(tmpdir(), "onco-bundle-")), request: served(bundle) });
    expect(supp.files.filter(f => f.type === "pdf").map(f => f.name)).toEqual(["ok.pdf"]);
  });

  it("inventories workbook structure without exposing cells or creating verifiable text", async () => {
    const { workbookInventory } = await import("./fulltext-digest");
    const { supplementFiles, pagesOf } = await import("./supplements");
    const data = zip({
      "xl/workbook.xml": "<workbook/>",
      "xl/worksheets/sheet3.xml": '<worksheet><sheetData><row><c r="A1"><v>private</v></c>' +
        '<c r="J1"><f>private</f><v>private</v></c></row><row><c r="A2"/></row></sheetData></worksheet>',
    }, true);
    const inventory = workbookInventory(data);
    expect(inventory).toMatchObject({ state: "structure-only", pages: [], worksheets: [
      { part: "xl/worksheets/sheet3.xml", rows: 2, referencedColumns: 2, formulas: 1 },
    ] });
    expect(JSON.stringify(inventory)).not.toContain("private");
    expect(workbookInventory(Buffer.from("private"))).toMatchObject({ state: "unreadable", pages: [] });
    expect(() => readZip(data, 8)).toThrow("budget");
    const urls: string[] = [];
    const archive = { version: "PMC456.2", hrefs: ["a.pdf", "a.xlsx", "missing.xlsx", "../outside.xlsx"] };
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-workbook-"));
    const request = async (url: string) => {
      urls.push(url);
      if (url.endsWith("missing.xlsx")) return new Response(null, { status: 404 });
      return new Response(url.endsWith(".pdf") ? "%PDF-1.4" : new Uint8Array(data));
    };
    const options = { cacheDir, request, archive };
    expect((await supplementFiles("PMC456", options)).files.map(f => f.name)).toEqual(["a.pdf"]);
    const result = await supplementFiles("PMC456", { ...options, inventory: true });
    expect(result.files.map(f => f.name)).toEqual(["a.pdf", "a.xlsx"]);
    expect(result.missingWorkbooks).toEqual(["missing.xlsx"]);
    expect(pagesOf(result.files[1], "layout")).toEqual([]);
    expect(urls.map(url => url.split("/").pop())).toEqual(["a.pdf", "a.xlsx", "missing.xlsx"]);
  });

  it("reads only manifest files from the same archive version and caches them outside the ZIP cache", async () => {
    const { supplementFiles } = await import("./supplements");
    const cacheDir = mkdtempSync(join(tmpdir(), "onco-manifest-"));
    const archive = { version: "PMC456.2", hrefs: ["a.pdf", "a.pdf", "../other.pdf", "https://example.org/b.pdf", "photo.jpg"] };
    const urls: string[] = [];
    const request = async (url: string) => { urls.push(url); return new Response("%PDF-1.4"); };
    const first = await supplementFiles("PMC456", { cacheDir, request, archive });
    expect(first.files.map(f => f.name)).toEqual(["a.pdf"]);
    expect((await supplementFiles("PMC456", { cacheDir, request, archive })).cached).toBe(true);
    expect(urls).toEqual(["https://pmc-oa-opendata.s3.amazonaws.com/PMC456.2/a.pdf"]);
  });

  it("falls back to the ZIP on a wrong version or non-PDF body", async () => {
    const { supplementFiles } = await import("./supplements");
    for (const version of ["PMC456.2", "PMC789.1"]) {
      const cacheDir = mkdtempSync(join(tmpdir(), "onco-version-"));
      const urls: string[] = [];
      const supp = await supplementFiles("PMC456", { cacheDir, archive: { version, hrefs: ["a.pdf"] },
        request: served(zip({ "appendix.pdf": Buffer.from("test") }), urls) });
      expect(supp.files.map(f => f.name)).toEqual(["appendix.pdf"]);
      expect(urls.join()).not.toContain("PMC789");
    }
  });

  it("limits OpenAlex leads to matching identifiers and open locations", async () => {
    const { openAlexLeads } = await import("./fulltext-digest");
    const works = [{ ids: { pmid: "https://pubmed.ncbi.nlm.nih.gov/123", doi: "https://doi.org/10.1234/abc" },
      locations: [{ is_oa: true, pdf_url: "https://example.org/one.pdf" }, { is_oa: false, landing_page_url: "https://example.org/pay" }] }];
    expect(openAlexLeads("12", works).leads).toEqual([]);
    const item = openAlexLeads("123", works);
    expect(item.doi).toBe("10.1234/abc");
    expect(item.leads.map(l => l.url)).toEqual(["https://example.org/one.pdf"]);
  });
});

it("verifies upgraded full-text rows in their owning file alongside new pool rows", () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-rows-"));
  const full = { section: "full-text", text: "from the body" };
  writeFileSync(join(dir, "paper-results-colon.json"), JSON.stringify({ "123": [
    { id: "upgraded", source: full }, { id: "excluded", source: { section: "abstract" } }, { source: full },
  ] }));
  writeFileSync(join(dir, "paper-results-fulltext-pool.json"), JSON.stringify({ "123": [{ id: "added", source: full }] }));
  expect(loadPapers(dir)[0][1].map(r => r.id)).toEqual(["upgraded", "paper-results-colon.json#123[2]", "added"]);
});

it("checks the declared table in the local batch even if the same cells exist elsewhere", async () => {
  const { checkBatch } = await import("./fulltext-digest");
  const dir = mkdtempSync(join(tmpdir(), "onco-local-"));
  const table = "<table-wrap><label>Table 1</label><table><tr><td>A</td><td>12</td></tr></table></table-wrap>";
  writeFileSync(join(dir, "PMC456.xml"), article.replace("</body>", table + "</body>"));
  const row = (location: string) => ({ id: location, source: { ...source, text: "A | 12", location } });
  const result = checkBatch({ "123": [row("Table 1"), row("Table 2"), row("Supplementary Table S1")] }, dir);
  expect(result).toEqual({ matched: 1, appendices: 1, problems: [
    "Table 2: mismatch at Table 2. List locations separated by semicolons in fragment order. Keep prose in document order and table fragments last.",
  ] });
});

it("checks pipe and space joined table spans against the same JATS breaks in single and batch mode", async () => {
  const { checkBatch, checkSpan } = await import("./fulltext-digest");
  const dir = mkdtempSync(join(tmpdir(), "onco-break-"));
  const table = "<table-wrap><label>Table 1</label><table><tr><td>Arm<break/>A</td><td>12</td><td>0.6,<break/>0.8</td></tr></table></table-wrap>";
  const xml = article.replace("</body>", table + "</body>");
  writeFileSync(join(dir, "PMC456.xml"), xml);
  const doc = checkedArticle(xml, { pmid: "123", pmcid: "PMC456" }, "cache").article;
  const row = doc.tables[0].rows[0];
  expect(row).toEqual(["Arm A", "12", "0.6,0.8"]);
  for (const text of [row.join(" | "), row.join(" ")]) {
    expect(checkSpan(text, doc)).toBe(true);
    expect(checkBatch({ "123": spans([["Table 1", text]]) }, dir).matched).toBe(1);
  }
  for (const text of ["Arm A | 1 | 0.6,0.8", "Arm A 12 0.6,0.9", "12 | Arm A", "Arm A | 0.6,0.8", " | "]) {
    expect(checkSpan(text, doc)).toBe(false);
    expect(checkBatch({ "123": spans([["Table 1", text]]) }, dir).problems).toHaveLength(1);
  }
});

function strictRun(dir: string, xml: string, rows: unknown[], flags: string[] = ["--no-supplement"]) {
  // Run the actual strict CLI on an isolated batch. Supply JATS over the fetch boundary, without network access.
  mkdirSync(join(dir, "src/data"), { recursive: true });
  const preload = join(dir, "fixture.mjs");
  writeFileSync(preload, `process.chdir(${JSON.stringify(dir)}); globalThis.fetch = async () => new Response(${JSON.stringify(xml)});`);
  writeFileSync(join(dir, "src/data/paper-results-test.json"), JSON.stringify({ "123": rows }));
  const result = spawnSync(process.execPath, ["--import", "tsx", "--import", preload,
    join(process.cwd(), "scripts/reasoning/verify-fulltext-spans.ts"), "--pmid", "123", "--strict", "--json", ...flags],
  { encoding: "utf8", env: { ...process.env, HOME: dir, ONCO_EVAL_HOME: dir, ONCO_EVAL_CONFIG: join(dir, "missing"),
    ONCO_EVAL_MODAL: "0", ONCO_EVAL_SITE: "", ONCO_EVAL_TOKEN: "" } });
  expect(existsSync(join(dir, "eval-queue"))).toBe(false);
  return result;
}

it("keeps strict success and the original supplement receipt for a wrong-table warning", () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-strict-table-"));
  try {
    const cache = join(dir, ".cache/onco-jats/supp/PMC456");
    mkdirSync(join(cache, "files"), { recursive: true });
    writeFileSync(join(cache, "files.complete"), "");
    const document = `<w:document><w:body><w:p><w:t>${filler}</w:t></w:p>
      <w:p><w:t>Table 3: Disease-free survival</w:t></w:p><w:tbl><w:tr>
      <w:tc><w:p><w:t>Age</w:t></w:p></w:tc><w:tc><w:p><w:t>0.76</w:t></w:p></w:tc>
      </w:tr></w:tbl></w:body></w:document>`;
    writeFileSync(join(cache, "files", "models.docx"), zip({ "word/document.xml": document }));
    const result = strictRun(dir, article, spans([["Appendix, Table 5", "Age | 0.76"]]), []);
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ strict: true, totals: { matched: 1 }, checks: [{
      status: "matched-supplement", supplement: { file: "models.docx", page: 1 },
      tableAudit: { status: "wrong-table", cited: "Table 5", found: [{ table: "Table 3" }] },
    }] });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

it("verifies only the named XML caption in the cached batch and independent strict CLI", async () => {
  const { checkBatch } = await import("./fulltext-digest");
  const dir = mkdtempSync(join(tmpdir(), "onco-figure-"));
  try {
    const xml = article.replace("</body>", `
      <fig><label>Figure 2.</label><caption><title>Survival estimates.</title>
        <p>The median <italic>overall</italic> survival has not been reached.</p><p>At 6 months, 64.2% (95% CI, 53.0 to 73.4).</p>
      </caption><alt-text>At 12 months, 42%.</alt-text></fig>
      <fig><label>Extended Data Fig. 2</label><caption><p>Separate estimate: 83%.</p></caption></fig></body>`);
    writeFileSync(join(dir, "PMC456.xml"), xml);
    const { figureCaptions, body } = checkedArticle(xml, { pmid: "123", pmcid: "PMC456" }, "cache").article;
    expect(figureCaptions.map(f => f.label)).toContain("Figure 2.");
    expect(body).not.toContain("Survival estimates.");
    const verified = spans([
      ["Fig. 2", "Survival estimates. The median overall survival has not been reached."],
      ["Figure 2, panel A", "64.2% (95% CI, 53.0 to 73.4)"],
      ["Extended Data Figure 2", "Separate estimate: 83%."],
    ]);
    const leads = spans([
      ["Figure 2", "At 12 months, 42%."],
      ["Figure 1", "The median overall survival has not been reached."],
      ["Figure 2", "Separate estimate: 83%."],
      ["Extended Data Fig. 2", "Survival estimates."],
      ["Figure 2", "12 vs 21"],
      ["Figure 2", "64.2% (95% CI, 53.0 to 73)"],
    ]);
    expect(checkBatch({ "123": verified }, dir)).toEqual({ matched: 3, appendices: 0, problems: [] });
    expect(checkBatch({ "123": leads }, dir).problems).toHaveLength(leads.length);
    const pass = strictRun(dir, xml, verified);
    expect(pass.status, pass.stderr).toBe(0);
    expect(JSON.parse(pass.stdout).totals).toMatchObject({ "matched-figure-caption": 3, matched: 3 });
    const fail = strictRun(dir, xml, leads);
    expect(fail.status, fail.stderr).toBe(1);
    expect(JSON.parse(fail.stdout).totals).toMatchObject({ "in-figure": leads.length, matched: 0 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("checks header cells separately against the named table in cached XML and a strict independent fetch", async () => {
  const { checkBatch } = await import("./fulltext-digest");
  const dir = mkdtempSync(join(tmpdir(), "onco-header-"));
  try {
    const xml = article.replace("</body>", `<table-wrap><label>Table 1</label><table>
      <thead><tr><th>A (n=12)</th><th>B (n=15)</th></tr></thead>
      <tbody><tr><td>Response</td><td>3</td></tr></tbody></table></table-wrap></body>`);
    writeFileSync(join(dir, "PMC456.xml"), xml);
    const row = (text: string, location = "Table 1") => ({
      id: "r", source: { ...source, text: "Results & harms: 12 vs 21." }, contextHeader: { location, text },
    });
    const good = row("A (n=12) | B (n=15)");
    const fabricated = row("A (n=12) | B (n=150)");
    expect(checkBatch({ "123": [good] }, dir)).toEqual({ matched: 2, appendices: 0, problems: [] });
    for (const bad of [fabricated, row(good.contextHeader.text, "Table 2"), row("B (n=15) | A (n=12)"), row("Response | 3")]) {
      expect(checkBatch({ "123": [bad] }, dir).problems[0]).toContain("r#contextHeader: mismatch");
      const checks = await verifyPaper("123", [bad], async () => new Response(xml), false);
      expect(checks.map(c => c.status)).toEqual(["matched-body", "mismatch"]);
    }

    for (const example of [good, fabricated]) {
      const result = strictRun(dir, xml, [example]);
      expect(result.status, result.stderr).toBe(example === good ? 0 : 1);
      expect(JSON.parse(result.stdout).totals).toMatchObject({ spans: 2, matched: example === good ? 2 : 1 });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("strict abstract spans", () => {
  it("checks the exact text from the identified MED record, including context and conflicts", async () => {
    const { sha256 } = await import("./abstract-source");
    const dir = mkdtempSync(join(tmpdir(), "onco-abstract-"));
    try {
      const body = JSON.stringify({ resultList: { result: [
        { pmid: "321", source: "MED", abstractText: "Wrong article." },
        { pmid: "123", source: "MED", abstractText: "<h4>Methods</h4>A &amp; B.<h4>Results</h4>20–25% <i>responded</i>. Elsewhere 19%." },
      ] } });
      const hash = sha256("A & B. 20–25% responded. Elsewhere 19%.");
      const flags = ["--abstract-only", "--pins", "123:europepmc:" + hash];
      const row = { source: { section: "abstract", text: "20–25% responded." }, context: { text: "A & B." },
        sourceConflict: { text: "Elsewhere 19%.", location: "Abstract" } };
      const good = strictRun(dir, body, [row], flags);
      expect(good.status, good.stderr).toBe(0);
      const receipt = JSON.parse(good.stdout);
      expect(receipt).toMatchObject({ strict: true, supplements: false, totals: { matched: 3, "matched-abstract": 3 } });
      expect(receipt.checks[0]).toMatchObject({ result: "paper-results-test.json#123[0]", provider: "europepmc", sha256: hash,
        quoteHash: sha256(row.source.text) });
      expect(good.stdout).not.toContain("responded");
      const bad = strictRun(dir, body, ["20-25% responded.", "20–25%  responded.", "Wrong article.", "20…responded.", " "]
        .map(text => ({ source: { section: "abstract", text } })), flags);
      expect(bad.status).toBe(1);
      expect(JSON.parse(bad.stdout).totals.mismatch).toBe(5);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 30000);

  it("falls back to the requested PubMed article only and refuses changed pins and non-abstract evidence", async () => {
    const { fetchAbstract, sha256 } = await import("./abstract-source");
    const { verifyAbstract, selectPapers } = await import("./verify-fulltext-spans");
    const request = async (url: string) => url.includes("efetch") ? new Response(`<PubmedArticleSet><PubmedArticle>
      <MedlineCitation><PMID>123</PMID><Article><Abstract><AbstractText Label="Methods">A &amp; B.</AbstractText>
      <AbstractText>Results.</AbstractText></Abstract></Article><OtherAbstract><AbstractText>Translation.</AbstractText></OtherAbstract>
      </MedlineCitation></PubmedArticle></PubmedArticleSet>`) : new Response("", { status: 503 });
    const doc = await fetchAbstract("123", request);
    expect(doc).toMatchObject({ provider: "pubmed", text: "A & B. Results.", sha256: sha256("A & B. Results.") });
    await expect(fetchAbstract("321", request)).rejects.toThrow("unconfirmed PMID");
    await expect(fetchAbstract("123", request, { provider: "pubmed", sha256: sha256("old") })).rejects.toThrow("differs");
    const source = { section: "abstract", text: "Results." };
    const checks = await verifyAbstract("123", [
      { id: "a", source: { ...source, location: "Table 1" } }, { id: "b", source: { ...source, section: "full-text" } },
      { id: "c", source, contextHeader: { location: "Table 2", text: "Results." } },
      { id: "d", source, context: { text: "Translation." } },
    ], request, doc);
    expect(checks.map(c => c.status)).toEqual(["mismatch", "mismatch", "mismatch", "matched-abstract", "mismatch"]);
    expect(() => selectPapers([], ["--abstract-only", "--strict", "--pmid", "123"])).toThrow("abstract results");
    expect(() => selectPapers([], ["--abstract-only", "--pmid", "123", "--pins", "321:pubmed:" + doc.sha256])).toThrow("Missing abstract pin");
  });
});

describe("post-cutover pool bundle and Convex edition loading", () => {
  it("loads full-text spans from ONCO_POOL_OVERLAY bundles even when src/data has no legacy paper-results JSON", () => {
    const dir = mkdtempSync(join(tmpdir(), "onco-overlay-spans-"));
    const prevCwd = process.cwd();
    const prevOverlay = process.env.ONCO_POOL_OVERLAY;
    try {
      mkdirSync(join(dir, "src/data/pool-bundles"), { recursive: true });
      const bundlePath = join(dir, "src/data/pool-bundles/pool-735.json");
      writeFileSync(bundlePath, JSON.stringify({
        format: "onco-pool-bundle-v1",
        pool: "735",
        wave: "wave90",
        paperResults: {
          "123": [{ id: "123-r1", source: { ...source, location: "Results", text: "Results & harms: 12 vs 21." } }],
        },
      }));
      process.chdir(dir);
      process.env.ONCO_POOL_OVERLAY = "src/data/pool-bundles/pool-735.json";
      const loaded = loadPapers();
      expect(loaded).toHaveLength(1);
      expect(loaded[0][0]).toBe("123");
      expect(loaded[0][1].map(r => r.id)).toEqual(["123-r1"]);

      // Also verify the strict CLI succeeds end-to-end against the bundle without legacy JSON files.
      const preload = join(dir, "fixture.mjs");
      writeFileSync(preload, `process.chdir(${JSON.stringify(dir)}); globalThis.fetch = async () => new Response(${JSON.stringify(article)});`);
      const cli = spawnSync(process.execPath, ["--import", "tsx", "--import", preload,
        join(prevCwd, "scripts/reasoning/verify-fulltext-spans.ts"), "--pmid", "123", "--strict", "--no-supplement", "--json"],
      { cwd: prevCwd, encoding: "utf8", env: { ...process.env, HOME: dir, ONCO_EVAL_HOME: dir, ONCO_EVAL_CONFIG: join(dir, "missing"),
        ONCO_EVAL_MODAL: "0", ONCO_EVAL_SITE: "", ONCO_EVAL_TOKEN: "", ONCO_POOL_OVERLAY: "src/data/pool-bundles/pool-735.json" } });
      expect(cli.status, cli.stderr).toBe(0);
      expect(JSON.parse(cli.stdout).totals).toMatchObject({ papers: 1, spans: 1, matched: 1 });
    } finally {
      process.chdir(prevCwd);
      if (prevOverlay === undefined) delete process.env.ONCO_POOL_OVERLAY;
      else process.env.ONCO_POOL_OVERLAY = prevOverlay;
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30000);
});
