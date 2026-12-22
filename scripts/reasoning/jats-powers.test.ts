import { describe, expect, it } from "vitest";
import { jatsToText } from "../landmark-papers";
import { checkAbstractRow, fetchAbstract } from "./abstract-source";
import { checkedArticle } from "./verify-fulltext-spans";

const xml = `<article><front><article-meta><article-id pub-id-type="pmid">1</article-id>
<abstract><p>ANC below 0.5 × 10<sup>9</sup>/L.</p></abstract></article-meta></front>
<body><sec><title>Results</title><p>Sensitivity was 10<sup>−</sup><sup>5</sup> and area 100 mg/m<sup>2</sup> was given to 109 patients.</p></sec></body></article>`;

describe("powers of ten in extracted text", () => {
  it("marks them in full text and keeps other text unchanged", () => {
    const { article } = checkedArticle(xml, { pmid: "1", pmcid: "PMC1" }, "europepmc");
    expect(article.body).toContain("Sensitivity was 10^-5 and area 100 mg/m2 was given to 109 patients.");
    expect(article.abstracts).toEqual(["ANC below 0.5 × 109/L.", "ANC below 0.5 × 10^9/L."].map(s => expect.stringContaining(s)));
  });

  it("accepts a marked abstract quote against the pinned flat hash, and never a false power", async () => {
    const request = async () => new Response(JSON.stringify({ resultList: { result: [
      { source: "MED", pmid: "1", abstractText: "ANC below 0.5 × 10<sup>9</sup>/L in 109 of 200." },
    ] } }));
    const doc = await fetchAbstract("1", request);
    expect(doc.text).toBe("ANC below 0.5 × 109/L in 109 of 200.");
    const check = (text: string) => checkAbstractRow("1", "r", { source: { section: "abstract", text } }, doc)[0].status;
    expect(check("0.5 × 10^9/L")).toBe("matched-abstract");
    expect(check("in 10^9 of 200")).toBe("mismatch");
    // A source without markup prints the power flat.
    const flat = await fetchAbstract("1", async () => new Response(JSON.stringify({ resultList: { result: [
      { source: "MED", pmid: "1", abstractText: "p = 2 × 10-4 and ANC 0.5 × 109/L." }] } })));
    expect(checkAbstractRow("1", "r", { source: { section: "abstract", text: "p = 2 × 10^-4 and ANC 0.5 × 10^9/L" } }, flat)[0].status).toBe("matched-abstract");
  });

  it("keeps the exponent when an abstract drops citation superscripts", () => {
    expect(jatsToText("<jats:p>3 × 10<jats:sup>6</jats:sup> cells<jats:sup>4</jats:sup>.</jats:p>")).toBe("3 × 10^6 cells.");
  });
});
