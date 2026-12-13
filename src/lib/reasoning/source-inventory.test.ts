import { describe, expect, it } from "vitest";
import { matchesFullTextSpan, normalizeFullTextXml, selectPapers, verifyPaper } from "../../../scripts/reasoning/verify-fulltext-spans";
import { samplingGroups, sourceInventory, supportedCriteria, type InventoryInput } from "./source-inventory";

const cancerGroups = ["lung", "gastrointestinal", "genitourinary", "haematologic", "gynaecologic", "central nervous system", "skin", "breast"];
const cancers = cancerGroups.map((group, i) => ({ id: "c" + i, group }));
const papers = cancers.map(({ id }, i) => ({
  id: "paper-" + i, pmid: String(i + 1), name: id, cancers: [id], trials: [] as string[], paperType: "rct",
}));
const input: InventoryInput = { cancers, papers, trials: [], paperResults: {}, claims: [], bindings: [] };
const body = { section: "full-text", text: "A result." } as const;
const abstract = { section: "abstract", text: "An abstract." } as const;

describe("source inventory", () => {
  it("covers eight groups, keeping unmatched papers outside Rare", () => {
    const report = sourceInventory({ ...input, papers: [...papers, { ...papers[0], id: "other", pmid: "9", cancers: [] }] });
    expect(report.rows.map(r => r.specialty)).toEqual(samplingGroups);
    expect(report.rows.map(r => r.papersIdentified)).toEqual(Array(8).fill(1));
    expect(report.unassigned.papersIdentified).toBe(1);
  });

  it("resolves paediatric parents and counts extractions awaiting a paper record", () => {
    const report = sourceInventory({
      ...input, cancers: [...cancers, { id: "child", group: "paediatric", parent: "c5" }],
      trials: [{ id: "study", cancers: ["child"] }], papers: [],
      paperResults: { "10": [{ id: "only", source: body }] }, resultTrials: new Map([["only", ["study"]]]),
    });
    expect(report.rows[5]).toMatchObject({ papersIdentified: 1, resultsExtracted: 1, resultsIdentified: 1 });
    expect(report.unassigned.papersIdentified).toBe(0);
  });

  it("counts a shared PMID and DOI, a pooled paper and repeated wiring only once", () => {
    const p = { ...papers[0], trials: ["z", "a"], doi: "10.0/test" };
    const report = sourceInventory({
      ...input, trials: [{ id: "a", cancers: ["c7"] }, { id: "z", cancers: ["c3"] }],
      papers: [p, { ...p, id: "alias" }, { ...p, pmid: undefined, id: "doi", doi: "https://doi.org/10.0/TEST" }],
      paperResults: { "1": [{ id: "r", source: body }, { id: "r", source: body }, { source: abstract },
        { id: "unbound", source: abstract }, { id: "uncited", source: body }] },
      bindings: [{ result: "r" }, { result: "r" }, { result: "uncited" }],
      claims: [{ evidence: [{ result: "r" }, { result: "r" }, { result: "unbound" }] }],
    });
    expect(report.rows.reduce((n, row) => n + row.papersIdentified, 0)).toBe(1);
    expect(report.rows[7]).toMatchObject({ papersIdentified: 1, abstractsRead: 1, documentedFullReads: 0,
      papersWithFullTextExtraction: 1, fullTextResults: 2, resultsExtracted: 4,
      resultsIdentified: 3, resultsBound: 2, resultsCited: 1 });
    expect(report.unreadQueue).toEqual([]);
  });

  it("keeps abstract-only trials in a deterministic full-text queue and separates reads from extraction", () => {
    const records = [{ ...papers[0], fullTextRead: true }, { ...papers[1], pmcid: "PMC2" }, papers[2],
      { ...papers[3], paperType: "review" }, papers[4]];
    const data = { ...input, papers: records, paperResults: { "3": [{ source: abstract }], "5": [{ source: body }] } };
    const report = sourceInventory(data);
    expect(report.unreadQueue).toEqual(sourceInventory({ ...data, papers: [...records].reverse() }).unreadQueue);
    expect(report.unreadQueue.map(p => [p.pmid, p.abstractRead])).toEqual([["2", false], ["3", true]]);
    expect(report.rows[0]).toMatchObject({ documentedFullReads: 1, resultsExtracted: 0 });
    expect(report.rows[4]).toMatchObject({ abstractsRead: 0, papersWithFullTextExtraction: 1 });
  });

  it("counts a sourced criterion once per decision trial and keeps Karnofsky distinct from ECOG", () => {
    const source = { text: "age 18 or older, KPS 70", url: "https://example.org", checkedOn: "2026-12-12", supports: ["ageMin", "kpsMin"] };
    const e = { ageMin: 18, kpsMin: 70, ecogMax: 0, renalMinCrCl: 70, sources: [source] };
    expect(supportedCriteria(e)).toEqual(["age", "kps"]);
    expect(supportedCriteria({ ecogMax: 0, sources: [{ ...source, text: "ECOG 0", supports: ["ecogMax"] }] })).toEqual(["ecog"]);
    const trial = { id: "t", decisionPhase3: true, cancers: ["c0"], envelopes: [e, e] };
    const { rows } = sourceInventory({ ...input, trials: [trial, trial, { ...trial, id: "other", envelopes: [] },
      { ...trial, id: "off", decisionPhase3: false }] });
    expect(rows[0]).toMatchObject({ decisionTrials: 2, trialsWithEnvelope: 1, criteria: { age: 1, kps: 1, ecog: 0, renal: 0 } });
  });
});

const xml = `<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
  <article-id pub-id-type="pmc">456</article-id><abstract>Abstract only 99</abstract></article-meta></front>
  <body><p>Re<italic>sults</italic> &amp; harms: 12&#160;vs
  21 (P &lt; 0.05).</p><table-wrap><table><tr><td>A</td><td>14</td><td>35</td></tr></table></table-wrap></body>
  <back><ref-list>Reference only 99</ref-list></back></article>`;
const source = { ...body, url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", text: "A 14 35" };

describe("JATS source spans", () => {
  it("combines PMID lists and repeated flags before limiting the audit", () => {
    const all: Parameters<typeof selectPapers>[0] = [["1", []], ["12", []], ["23", []], ["34", []]];
    expect(selectPapers(all, []).papers).toEqual(all);
    const args = ["--pmid", "34, 12", "--pmid", "23,12"];
    expect(selectPapers(all, args).papers).toEqual(all.slice(1));
    expect(selectPapers(all, [...args, "--limit", "1", "--json"])).toEqual({ papers: [all[1]], json: true });
    expect(selectPapers(all, ["--pmid", "99"]).papers).toEqual([]);
    expect(() => selectPapers(all, ["--pmid", "12,"])).toThrow("--pmid");
  });

  it("preserves inline text, entity values, cell order and numeric boundaries", () => {
    const text = normalizeFullTextXml(xml);
    expect(matchesFullTextSpan("Results & harms: 12  vs 21 (P < 0.05).", text)).toBe(true);
    expect(matchesFullTextSpan("A 14 35", text)).toBe(true);
    for (const wrong of ["A 35 14", "A 41 35", "A 14 3", "21 vs 12", "12 ... 21", "P > 0.05",
      "Abstract only 99", "Reference only 99", "  "]) expect(matchesFullTextSpan(wrong, text), wrong).toBe(false);
  });

  it("falls back once per document, skips abstracts and checks each span", async () => {
    const urls: string[] = [];
    const checks = await verifyPaper("123", [{ id: "a", source: abstract }, { id: "r", source },
      { id: "s", source: { ...source, text: "A 14 53" } }], async url => {
      urls.push(String(url));
      return urls.length === 1 ? new Response("", { status: 404 }) : new Response("<pmc-articleset>" + xml + "</pmc-articleset>");
    });
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain("PMC456/fullTextXML");
    expect(urls[1]).toContain("db=pmc");
    expect(checks.map(c => c.status)).toEqual(["matched-table", "mismatch"]);
  });

  it("checks prose, ordered cells and footnotes in their own structures", async () => {
    const article = xml.replace("</body>", `
      <p>Control 35 14. Safety through 30 days.</p>
      <table-wrap><label>Table 2</label><table>
        <thead><tr><th>Arm</th><th>Early</th><th>Late</th></tr></thead>
        <tbody><tr><th>Control</th><td>14</td><td>35</td></tr>
          <tr><th>Change</th><td>−1·25</td><td>2–4</td></tr>
          <tr><th>Interval</th><td>1.04 (0.56,<break/>1.93)</td><td>1,000</td></tr></tbody>
      </table><table-wrap-foot><fn><label>a</label><p>Safety through 30 days.</p></fn>
        <p>Denominator: 125 patients.</p></table-wrap-foot></table-wrap></body>`);
    const spans = [
      ["Results", "Results & harms: 12 vs 21", "matched-body"],
      ["Table 2", "Arm | Early| Late", "matched-table"],
      ["Table 2", "Control|14 | 35", "matched-table"],
      ["Table 2", "Control | 35 | 14", "mismatch"],
      ["Table 2", "Control 35 14", "mismatch"],
      ["Table 2", "Change | -1.25 | 2-4", "matched-table"],
      ["Table 2", "Change | 1.25 | 2-4", "mismatch"],
      ["Table 2", "14|35|Change", "mismatch"],
      ["Table 2", "Interval 1.04 (0.56,1.93) 1,000", "matched-table"],
      ["Table 2", "Interval | 1.04 (0.56,1.93) | 1,000", "matched-table"],
      ["Table 2", "Interval | 1.04 (0.56,1.39) | 1,000", "mismatch"],
      ["Table 2", "Interval | 1.04 (0.56,1.93) | 1, 000", "mismatch"],
      ["Table 2, footnote a", "a | Safety through 30 days.", "matched-footnote"],
      ["Table 2, footnote a", "Safety through 30 days.", "matched-footnote"],
      ["Table 2, footnote", "Denominator: 125 patients.", "matched-footnote"],
      ["Table 2, footnote", "Control 14 35", "mismatch"],
      ["Table 2", "1.25", "mismatch"],
      ["Table 2", "-1.2", "mismatch"],
      ["Results", "sults & harms", "mismatch"],
    ];
    const checks = await verifyPaper("123", spans.map(([location, text]) =>
      ({ id: text, source: { ...source, location, text } })), async () => new Response(article));
    expect(checks.map(c => c.status)).toEqual(spans.map(([, , status]) => status));
  });

  it("reports linked files as candidates and never counts figure or appendix locations as verified", async () => {
    const article = xml.replace("</body>", `
      <fig><caption>Unverified image</caption></fig>
      <supplementary-material xmlns:xlink="http://www.w3.org/1999/xlink">
        <label>Appendix 1</label><media xlink:href="appendix.pdf"/><ext-link xlink:href="appendix.pdf"/>
      </supplementary-material></body>`);
    const spans = ["Appendix 1", "Supplement", "Table S2", "Figure S1", "Figure 1", "Results, Figure 1"]
      .map(location => ({ id: location, source: { ...source, location, text: "Results & harms" } }));
    const checks = await verifyPaper("123", spans, async () => new Response(article));
    for (const check of checks.slice(0, 4)) expect(check).toMatchObject({
      status: "in-supplementary-appendix", supplements: [{ label: "Appendix 1", href: "appendix.pdf" }],
    });
    expect(checks.slice(4).map(c => c.status)).toEqual(["in-figure", "matched-body"]);
    expect((await verifyPaper("123", spans.slice(0, 1), async () => new Response(xml)))[0].supplements).toEqual([]);
    expect((await verifyPaper("123", spans.slice(0, 1), async () => new Response("")))[0].status).toBe("xml-unavailable");
  });

  it("classifies missing XML, HTML and wrong-paper responses separately from mismatches", async () => {
    for (const response of ["<html><body>A 14 35</body></html>", xml.replace("123", "999"), "<article/>", ""]) {
      const checks = await verifyPaper("123", [{ id: "r", source }], async () => new Response(response));
      expect(checks[0].status).toBe("xml-unavailable");
    }
  });
});
