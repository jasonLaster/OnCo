import { describe, expect, test } from "bun:test";
import { parseJats, parseAbstract, capArticle } from "../convex/lib/jats.js";
import { getArticle } from "../convex/articles.js";

const xml = `<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
<article-id pub-id-type="pmcid">PMC456</article-id><title-group><article-title>A &amp; B</article-title></title-group>
<abstract><sec><title>Methods</title><p>First <italic>line</italic>.</p></sec></abstract></article-meta></front>
<body><sec><title>Results</title><p>Received <bold>25</bold> mg/m<sup>2</sup> &#x2212; 5%.<sup><xref ref-type="bibr">4</xref></sup></p>
<sec><title>Safety</title><p>AEs<table-wrap><label>Table 2.</label><caption><title>Adverse events</title></caption>
<table><thead><tr><th colspan="2">Trial<sup>a</sup></th></tr><tr><th>AE</th><th>n (%)</th></tr></thead>
<tbody><tr><th>Treatment-related AEs</th><td>40 (35.7)</td></tr></tbody></table>
<table-wrap-foot><fn><label>a</label><p>Adjuvant phase</p></fn></table-wrap-foot></table-wrap></p></sec></sec></body></article>`;

describe("JATS reader", () => {
  test("preserves nested sections, units, numbers, and structured abstracts", () => {
    const result = parseJats(xml);
    expect(result.title).toBe("A & B");
    expect(result.abstract).toEqual([{ id: "a0", heading: "Methods", text: "First line." }]);
    expect(result.sections.map(s => [s.heading, s.level])).toEqual([
      ["Results", 1],
      ["Safety", 2],
    ]);
    expect(result.sections[0].blocks[0].text).toBe("Received 25 mg/m^2 − 5%.");
    expect(result.sections[1].blocks[0].text).toBe("AEs");
  });
  test("keeps table groups, labels, rows and footnotes separate", () => {
    expect(parseJats(xml).sections[1].blocks[1]).toMatchObject({
      type: "table",
      label: "Table 2.",
      caption: "Adverse events",
      headers: [["Trial a"], ["AE", "n (%)"]],
      rows: [["Treatment-related AEs", "40 (35.7)"]],
      foot: "a Adjuvant phase",
      spans: { "h0-0": { colSpan: 2, rowSpan: 1 } },
    });
  });
  test("reads Europe PMC abstract HTML and plain text", () => {
    expect(parseAbstract("<h4>Methods</h4>First.<h4>Results</h4><p>Values &lt; 5%.</p>")).toEqual([
      { id: "a0", heading: "Methods", text: "First." },
      { id: "a1", heading: "Results", text: "Values < 5%." },
    ]);
    expect(parseAbstract("Unstructured.")).toEqual([{ id: "a0", text: "Unstructured." }]);
  });
  test("ignores empty, malformed and non-article responses", () => {
    for (const input of ["", "<article><body><p>unclosed</body>", "<html><body>error</body></html>"]) {
      expect(parseJats(input)).toMatchObject({ abstract: [], sections: [] });
    }
  });
  test("caps UTF-8 payloads on block boundaries while keeping subsequent prose", () => {
    const paper = parseJats(xml);
    const section = paper.sections[0];
    section.blocks.unshift({ type: "paragraph", id: "giant", text: "漢".repeat(300000) });
    const capped = capArticle(paper);
    expect(capped.truncated).toBe(true);
    expect(capped.sections[0].blocks.length).toBe(1);
    expect(JSON.stringify(capped)).not.toContain("漢");
    expect(Buffer.byteLength(JSON.stringify(capped))).toBeLessThanOrEqual(750000);
  });
});

test("article action checks identity, falls back on unavailable XML, and reuses the cache", async () => {
  const original = globalThis.fetch;
  const requests: string[] = [];
  const entries = new Map();
  const ctx = {
    runQuery: async (_, { key }) => entries.get(key),
    runMutation: async (_, row) => {
      entries.set(row.key, { ...row, fetchedAt: Date.now() });
      entries.set(row.pmcid, entries.get(row.key));
    },
  };
  try {
    globalThis.fetch = async url => {
      requests.push(String(url));
      if (String(url).endsWith("fullTextXML")) throw new Error("timeout");
      return Response.json({
        resultList: {
          result: [
            { pmid: "111", title: "Other study" },
            { pmid: "123", pmcid: "PMC456", title: "A study", abstractText: "<h4>Results</h4>Text." },
          ],
        },
      });
    };
    const article = await getArticle._handler(ctx, { pmid: "123" });
    expect(article).toMatchObject({
      title: "A study",
      sourceKind: "abstract-only",
      abstract: [{ id: "a0", heading: "Results", text: "Text." }],
    });
    expect(await getArticle._handler(ctx, { url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/" })).toEqual(
      article,
    );
    expect(await getArticle._handler(ctx, { url: "https://example.org/" })).toBeNull();
    expect(requests.length).toBe(2);
    expect(requests.every(url => url.startsWith("https://www.ebi.ac.uk/europepmc/"))).toBe(true);
  } finally {
    globalThis.fetch = original;
  }
});

test("an open article can recover immediately after an XML outage", async () => {
  const original = globalThis.fetch;
  const saved: string[] = [];
  const ctx = {
    runQuery: async () => null,
    runMutation: async (_, row) => {
      saved.push(row.key);
    },
  };
  let available = false;
  try {
    globalThis.fetch = async url =>
      String(url).endsWith("fullTextXML")
        ? available
          ? new Response(xml)
          : new Response(null, { status: 503 })
        : Response.json({
            resultList: {
              result: [
                {
                  pmid: "123",
                  pmcid: "PMC456",
                  isOpenAccess: "Y",
                  title: "A study",
                  abstractText: "Results.",
                },
              ],
            },
          });
    expect((await getArticle._handler(ctx, { pmcid: "PMC456" })).sourceKind).toBe("abstract-only");
    expect(saved).toEqual([]);
    available = true;
    const article = await getArticle._handler(ctx, { pmcid: "PMC456" });
    expect(article.sourceKind).toBe("pmc-fulltext");
    expect(article.sections[1].blocks[1].rows[0][1]).toBe("40 (35.7)");
    expect(saved).toEqual(["123"]);
  } finally {
    globalThis.fetch = original;
  }
});

test("a mismatched PMC hint cannot attach another paper's full text to a PMID", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async url =>
      String(url).endsWith("fullTextXML")
        ? new Response(xml)
        : Response.json({
            resultList: { result: [{ pmid: "789", title: "Other paper", abstractText: "Other abstract." }] },
          });
    const result = await getArticle._handler(
      { runQuery: async () => null, runMutation: async () => {} },
      { pmid: "789", pmcid: "PMC456" },
    );
    expect(result).toMatchObject({
      pmid: "789",
      pmcid: "",
      title: "Other paper",
      sourceKind: "abstract-only",
      sections: [],
    });
  } finally {
    globalThis.fetch = original;
  }
});
