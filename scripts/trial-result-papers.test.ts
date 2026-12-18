import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { classifyPaper, corpusPmids, endOfDate, isClosed, isRecommended, parsePubmedXml, priorityFor, readingRoute } from "./trial-result-papers";

const XML = `<PubmedArticleSet>
<PubmedArticle><MedlineCitation><PMID Version="1">111</PMID>
<Article><Journal><JournalIssue><PubDate><Year>2019</Year></PubDate></JournalIssue></Journal>
<ArticleTitle>Pembrolizumab versus chemotherapy: a &lt;i&gt;randomised&lt;/i&gt; phase 3 trial.</ArticleTitle>
<DataBankList>
<DataBank><DataBankName>ClinicalTrials.gov</DataBankName><AccessionNumberList><AccessionNumber>NCT01234567</AccessionNumber></AccessionNumberList></DataBank>
<DataBank><DataBankName>GENBANK</DataBankName><AccessionNumberList><AccessionNumber>NCT99999999</AccessionNumber></AccessionNumberList></DataBank>
</DataBankList>
<PublicationTypeList><PublicationType UI="D016449">Randomized Controlled Trial</PublicationType><PublicationType UI="D016428">Journal Article</PublicationType></PublicationTypeList>
</Article></MedlineCitation>
<PubmedData><ReferenceList><Reference><ArticleIdList><ArticleId IdType="pubmed">222</ArticleId></ArticleIdList></Reference></ReferenceList></PubmedData></PubmedArticle>
<PubmedArticle><MedlineCitation><PMID Version="1">333</PMID><Article><ArticleTitle>Review of things.</ArticleTitle></Article></MedlineCitation></PubmedArticle>
</PubmedArticleSet>`;

describe("trial-result-papers", () => {
  it("reads the NCT id from the ClinicalTrials.gov data bank only", () => {
    const [a, b] = parsePubmedXml(XML);
    expect(a).toMatchObject({ pmid: "111", ncts: ["NCT01234567"], year: 2019 });
    expect(a!.pubTypes).toEqual(["Randomized Controlled Trial", "Journal Article"]);
    expect(a!.title).toBe("Pembrolizumab versus chemotherapy: a <i>randomised</i> phase 3 trial.".replace(/<[^>]+>/g, ""));
    expect(b).toMatchObject({ pmid: "333", ncts: [] });
  });

  it("calls a trial closed by status or by a past primary completion date", () => {
    expect(isClosed({ status: "COMPLETED" }, "2026-12-18")).toBe(true);
    expect(isClosed({ status: "TERMINATED" }, "2026-12-18")).toBe(true);
    expect(isClosed({ status: "WITHDRAWN" }, "2026-12-18")).toBe(false);
    expect(isClosed({ status: "RECRUITING", primaryCompletion: "2019-01" }, "2026-12-18")).toBe(false);
    expect(isClosed({ status: "UNKNOWN", primaryCompletion: "2019-01" }, "2026-12-18")).toBe(true);
    expect(isClosed({ status: "UNKNOWN", primaryCompletion: "2026-12" }, "2026-12-18")).toBe(false);
    expect(isClosed({ status: "UNKNOWN", primaryCompletion: "2026-11" }, "2026-12-18")).toBe(true);
    expect(isClosed({ status: "UNKNOWN" }, "2026-12-18")).toBe(false);
    expect(endOfDate("2024-02")).toBe("2024-02-29");
  });

  it("keeps a results report and says why", () => {
    expect(classifyPaper({ title: "Nivolumab plus ipilimumab: final results", pubTypes: ["Clinical Trial, Phase III", "Journal Article"] }))
      .toEqual({ keep: true, confidence: "high", reason: "pubType:Clinical Trial, Phase III" });
    expect(classifyPaper({ title: "Patient-reported outcomes from the X trial", pubTypes: ["Journal Article"] }))
      .toMatchObject({ keep: true, confidence: "medium" });
    expect(classifyPaper({ title: "Docetaxel versus observation: a randomised study", pubTypes: ["research-article"] }).keep).toBe(true);
  });

  it("drops protocols, reviews, pooled analyses and bare journal articles", () => {
    expect(classifyPaper({ title: "A review", pubTypes: ["Review", "Journal Article"] }).keep).toBe(false);
    expect(classifyPaper({ title: "Results", pubTypes: ["Meta-Analysis"] }).reason).toBe("pubType:Meta-Analysis");
    expect(classifyPaper({ title: "Rationale and design of the Y trial", pubTypes: ["Clinical Trial, Phase III"] }).reason).toBe("title:protocol");
    expect(classifyPaper({ title: "Study protocol for a randomised trial", pubTypes: ["Randomized Controlled Trial"] }).keep).toBe(false);
    expect(classifyPaper({ title: "Cost-effectiveness of Z", pubTypes: ["Randomized Controlled Trial"] }).reason).toBe("title:economic");
    expect(classifyPaper({ title: "The biology of cancer", pubTypes: ["Journal Article"] })).toEqual({ keep: false, reason: "no-trial-signal" });
    expect(classifyPaper({ title: "Outcomes of radiotherapy in a retrospective cohort study", pubTypes: ["Journal Article"] }).keep).toBe(false);
    expect(classifyPaper({ title: "A review of treatment", pubTypes: ["review-article"] }).keep).toBe(false);
  });

  it("ranks phase 3 over 2 over the rest, then newer over older", () => {
    const p3 = priorityFor(["PHASE3"], 2015, 2026);
    const p2 = priorityFor(["PHASE2"], 2026, 2026);
    const p1 = priorityFor(["PHASE1"], 2026, 2026);
    expect(p3).toBeGreaterThan(p2);
    expect(p2).toBeGreaterThan(p1);
    expect(priorityFor(["PHASE3"], 2025, 2026)).toBeGreaterThan(priorityFor(["PHASE3"], 2005, 2026));
    expect(priorityFor(["PHASE2", "PHASE3"], 2020, 2026)).toBe(priorityFor(["PHASE3"], 2020, 2026));
  });

  it("holds back a title-only match that PubMed alone found", () => {
    expect(isRecommended({ confidence: "high", linkedBy: ["pubmed-secondary-source"] })).toBe(true);
    expect(isRecommended({ confidence: "medium", linkedBy: ["ctgov-result-reference"] })).toBe(true);
    expect(isRecommended({ confidence: "medium", linkedBy: ["pubmed-secondary-source"] })).toBe(false);
  });

  it("finds PMIDs that already have extracted results, in one pass", () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-"));
    writeFileSync(join(dir, "paper-results-a.json"), JSON.stringify({ "111": [{ id: "r1" }], "222": [] }));
    writeFileSync(join(dir, "other.json"), JSON.stringify({ "333": [] }));
    expect([...corpusPmids(new Set(["111", "333", "444"]), dir)]).toEqual(["111"]);
  });

  it("reads full text only when S3 has the open copy for the same PMID", () => {
    expect(readingRoute({ s3Oa: true, s3PmidMatches: true })).toBe("full-text");
    expect(readingRoute({ s3Oa: true, s3PmidMatches: false })).toBe("abstract-only");
    expect(readingRoute({ s3Oa: false, s3PmidMatches: true })).toBe("abstract-only");
    expect(readingRoute({})).toBe("abstract-only");
  });
});
