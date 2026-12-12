import { describe, expect, it } from "vitest";
import { matchesFullTextSpan, normalizeFullTextXml, verifyPaper } from "../../../scripts/reasoning/verify-fulltext-spans";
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
    expect(checks.map(c => c.status)).toEqual(["matched", "mismatch"]);
  });

  it("classifies missing XML, HTML and wrong-paper responses separately from mismatches", async () => {
    for (const response of ["<html><body>A 14 35</body></html>", xml.replace("123", "999"), "<article/>", ""]) {
      const checks = await verifyPaper("123", [{ id: "r", source }], async () => new Response(response));
      expect(checks[0].status).toBe("xml-unavailable");
    }
  });
});
