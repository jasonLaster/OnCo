import { describe, expect, it } from "vitest";
import { checkEvidence, reviewSources } from "./verify-paper-result-review-evidence";
import type { PaperReview } from "../src/lib/paper-result-v2";

const review: PaperReview = {
  pmid: "123", reviewedBy: "test",
  groups: { A: { decision: "not-an-arm", evidence: "Drug A" }, B: { decision: "unsure", note: "Assignment unclear" } },
  endpoints: { Response: { decision: "none", evidence: "Cases: 1·2–4%" } },
};
const abstract = (abstractText: string) => Response.json({ resultList: { result: [
  { pmid: "123", source: "MED", pmcid: "PMC456", abstractText },
] } });
const xml = (id = "123") => new Response(`<article><front><article-meta>
  <article-id pub-id-type="pmid">${id}</article-id><article-id pub-id-type="pmc">456</article-id>
  <abstract><p>Drug <italic>A</italic></p></abstract></article-meta></front>
  <body><table-wrap><table><tr><th>Cases:</th><td>1·2–4%</td></tr></table></table-wrap></body>
  <back><ref-list><ref>Reference only</ref></ref-list></back></article>`);

describe("review evidence", () => {
  it("checks both kinds, including optional evidence, and keeps JATS punctuation and cell boundaries", async () => {
    const { sources } = await reviewSources("123", async url => url.includes("search?") ? abstract("Other text") : xml());
    expect(checkEvidence(review, sources)).toMatchObject([
      { kind: "groups", label: "A", status: "found", section: "abstract" },
      { kind: "endpoints", label: "Response", status: "found", section: "full-text" },
    ]);
    expect(checkEvidence(review, sources.map(s => ({ ...s, text: "Drug\n\t A Cases:\u00a01·2–4%" })))
      .map(r => r.status)).toEqual(["found", "found"]);
    expect(checkEvidence({ ...review, groups: { X: { decision: "not-an-arm", evidence: "Reference only" } } }, sources)[0].status)
      .toBe("not-found");
  });

  it("rejects case changes, omitted words, partial words and digits, and typographic substitutions", () => {
    for (const [evidence, text] of [
      ["drug A", "Drug A"], ["Drug … A", "Drug and placebo A"], ["Drug", "DrugB"], ["12", "120"],
      ["1.2", "1·2"], ["2-4", "2–4"], ["Cases: | 4%", "Cases: 4%"], [" ", " Cases"],
      ["12", "−12"], ["12", "12.5"], ["12", "12·5"],
    ]) {
      const rows = checkEvidence({ ...review, groups: { X: { decision: "not-an-arm", evidence } } },
        [{ section: "abstract", provider: "test", sha256: "hash", text }]);
      expect(rows[0].status, evidence).toBe("not-found");
    }
  });

  it("accepts only the heading actually printed, without changing case or adding a colon", async () => {
    const { sources } = await reviewSources("123", async url => url.includes("search?")
      ? abstract("<h4>Methods</h4>Drug A<h4>RESULTS:</h4>Cases: 1·2–4%") : xml("999"));
    const check = (evidence: string) => checkEvidence({ ...review, groups: { A: { decision: "not-an-arm", evidence } } }, sources)[0];
    expect(check("Methods Drug A")).toMatchObject({ status: "found", withHeadings: true });
    expect(check("RESULTS: Cases: 1·2–4%")).toMatchObject({ status: "found", withHeadings: true });
    expect(check("METHODS Drug A").status).toBe("not-found");
    expect(check("Methods: Drug A").status).toBe("not-found");
    expect(check("RESULTS: Drug A").status).toBe("not-found");
    expect(check("Drug A").withHeadings).toBeUndefined();
  });

  it("keeps an identified abstract when XML is for a different paper, without joining sources", async () => {
    const { sources } = await reviewSources("123", async url => url.includes("search?") ? abstract("Drug A Cases:") : xml("999"));
    expect(checkEvidence(review, [...sources, { ...sources[0], text: "1·2–4%" }]).map(r => r.status)).toEqual(["found", "not-found"]);
  });

  it("looks up missing article IDs in PubMed only for unresolved quotes and checks the PMID", async () => {
    const calls: string[] = [];
    const request = (pmid: string) => async (url: string) => {
      calls.push(url);
      if (url.includes("search?")) return Response.json({ resultList: { result: [
        { pmid: "123", source: "MED", abstractText: "Drug A" },
      ] } });
      if (url.includes("db=pubmed")) return new Response(`<PubmedArticleSet><PubmedArticle>
        <MedlineCitation><PMID>${pmid}</PMID></MedlineCitation>
        <PubmedData><ArticleIdList><ArticleId IdType="pmc">PMC456</ArticleId></ArticleIdList></PubmedData>
      </PubmedArticle></PubmedArticleSet>`);
      return xml();
    };
    await reviewSources("123", request("123"), { ...review, endpoints: {} });
    expect(calls).toHaveLength(1);
    const full = await reviewSources("123", request("123"), review);
    expect(full.pmcid).toBe("PMC456");
    expect(checkEvidence(review, full.sources)[1]).toMatchObject({ status: "found", section: "full-text" });
    const wrong = await reviewSources("123", request("999"), review);
    expect(wrong.pmcid).toBeUndefined();
    expect(checkEvidence(review, wrong.sources)[1].status).toBe("not-found");
  });

  it("distinguishes missing text from a mismatch and can use XML even when the abstract is empty", async () => {
    const unavailable = await reviewSources("123", async () => new Response("", { status: 404 }));
    expect(checkEvidence(review, unavailable.sources).map(r => r.status)).toEqual(["no-text-available", "no-text-available"]);
    const full = await reviewSources("123", async url => url.includes("search?") ? abstract("") : xml());
    expect(checkEvidence(review, full.sources).map(r => r.status)).toEqual(["found", "found"]);
  });
});
