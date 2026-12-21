import { expect, test } from "bun:test";
import * as cache from "../convex/articleCache.js";
import { getArticle } from "../convex/articles.js";
import type { Download } from "./article-sources";
import { sha256Hex, type RpcClient } from "./client";
import {
  buildDoiOnlyArticle,
  indexInventory,
  matchesTitleAndAuthors,
  normalizeCrossrefAbstract,
  normalizeDoi,
  processNoPmidPaper,
  resolveNoPmidPaper,
  selectNoPmidPapers,
  summarizeInventory,
  upsertDoiOnlyArticle,
  type ArticleStatus,
  type NoPmidPaperEntity,
} from "./doi-article-backfill";

const handlerOf = (fn: unknown) => (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;

function cacheFixture() {
  const rows: Array<Record<string, unknown> & { _id: string }> = [];
  const blobs = new Map<string, { bytes: Uint8Array; contentType: string; sha256: string }>();
  let seq = 0;

  const ctx = {
    db: {
      query: () => ({
        withIndex: (_name: string, fn: (q: { eq: (field: string, value: unknown) => unknown }) => unknown) => {
          let field = "";
          let value: unknown;
          fn({
            eq: (f, v) => {
              field = f;
              value = v;
              return null;
            },
          });
          return {
            unique: async () => rows.find(r => r[field] === value) ?? null,
          };
        },
        paginate: async () => ({ page: rows, isDone: true, continueCursor: "" }),
      }),
      insert: async (_table: string, doc: Record<string, unknown>) => {
        const id = "row-" + ++seq;
        rows.push({ _id: id, ...doc });
        return id;
      },
      patch: async (id: string, patch: Record<string, unknown>) => {
        const idx = rows.findIndex(r => r._id === id);
        if (idx >= 0) rows[idx] = { ...rows[idx], ...patch };
      },
      system: {
        get: async (_table: string, id: string) => {
          const blob = blobs.get(id);
          return blob ? { size: blob.bytes.length, contentType: blob.contentType, sha256: blob.sha256 } : null;
        },
      },
    },
    storage: {
      generateUploadUrl: async () => `http://127.0.0.1:3210/upload/${++seq}`,
      getUrl: async (id: string) => `https://storage.example/${id}`,
      delete: async (id: string) => {
        blobs.delete(id);
      },
    },
  };

  const rpc = (async (op: string, args: Record<string, unknown> = {}) => {
    if (op === "articleUpsert") return handlerOf(cache.articleUpsert)(ctx, args);
    if (op === "articleUploadUrl") return handlerOf(cache.articleUploadUrl)(ctx, args);
    if (op === "articleBackfillStatus") return handlerOf(cache.articleBackfillStatus)(ctx, args);
    throw Error("Unexpected op: " + op);
  }) as RpcClient;

  const post = async (_url: string, init?: RequestInit) => {
    const id = "blob-" + ++seq;
    const bytes = new Uint8Array(init?.body as Uint8Array);
    const contentType = (init?.headers as Record<string, string>)["Content-Type"];
    blobs.set(id, { bytes, contentType, sha256: sha256Hex(bytes) });
    return new Response(JSON.stringify({ storageId: id }), { status: 200 });
  };

  return { ctx, rows, blobs, rpc, post };
}

test("normalizeDoi strips URL/prefix, lowercases, and rejects invalid DOIs", () => {
  expect(normalizeDoi("10.1200/JCO.2025.43.16_suppl.4000")).toBe("10.1200/jco.2025.43.16_suppl.4000");
  expect(normalizeDoi("https://doi.org/10.1056/NEJMoa1507643")).toBe("10.1056/nejmoa1507643");
  expect(normalizeDoi("http://dx.doi.org/10.1016/S0140-6736(15)01281-7")).toBe("10.1016/s0140-6736(15)01281-7");
  expect(normalizeDoi("DOI: 10.1093/annonc/mdz394")).toBe("10.1093/annonc/mdz394");
  expect(normalizeDoi("not-a-doi")).toBeUndefined();
  expect(normalizeDoi("")).toBeUndefined();
  expect(normalizeDoi(undefined)).toBeUndefined();
});

test("selectNoPmidPapers filters paper entities lacking PMID and preserves hints", () => {
  const selected = selectNoPmidPapers([
    { id: "drug-1", kind: "drug", name: "Nivolumab" },
    { id: "paper-with-pmid", kind: "paper", pmid: "12345678", name: "Has PMID" },
    { id: "paper-with-idx-pmid", kind: "paper", pubmedIndex: { pmid: "87654321" }, name: "Has PubMedIndex PMID" },
    {
      id: "paper-doi-only",
      kind: "paper",
      name: "CheckMate 577 ASCO 2025",
      doi: "https://doi.org/10.1200/JCO.2025.43.16_suppl.4000",
      year: 2025,
      journal: "J Clin Oncol",
      authors: "Kelly RJ, et al.",
    },
    {
      id: "paper-no-doi",
      kind: "paper",
      name: "Huggins and Hodges 1941",
      aka: ["Studies on prostatic cancer. I."],
      year: 1941,
      authors: "Huggins C, Hodges CV.",
      links: [{ label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/4625049/" }],
    },
  ]);

  expect(selected).toHaveLength(2);
  expect(selected[0]).toMatchObject({
    entityId: "paper-doi-only",
    doi: "10.1200/jco.2025.43.16_suppl.4000",
    year: 2025,
  });
  expect(selected[1]).toMatchObject({
    entityId: "paper-no-doi",
    aka: ["Studies on prostatic cancer. I."],
  });
  expect(selected[1].doi).toBeUndefined();
});

test("normalizeCrossrefAbstract and buildDoiOnlyArticle produce valid Article payloads cached and served by getArticle", async () => {
  const rawAbstract =
    "<jats:sec><jats:title>Background</jats:title><jats:p>CheckMate 577 showed DFS benefit.</jats:p></jats:sec>" +
    "<jats:sec><jats:title>Results</jats:title><jats:p>Median OS was 51.7 months (<jats:italic>P</jats:italic> = 0.04).</jats:p></jats:sec>";
  expect(normalizeCrossrefAbstract(rawAbstract)).toContain("<h4>Background</h4>");

  const paper: NoPmidPaperEntity = {
    entityId: "paper-cm577",
    doi: "10.1200/jco.2025.43.16_suppl.4000",
    title: "CheckMate 577 OS",
    year: 2025,
    journal: "J Clin Oncol",
  };
  const article = buildDoiOnlyArticle(paper, {
    doi: paper.doi!,
    crossref: {
      DOI: "10.1200/JCO.2025.43.16_suppl.4000",
      title: ["Adjuvant nivolumab in resected esophageal cancer: First OS results from CheckMate 577."],
      author: [
        { family: "Kelly", given: "Ronan Joseph" },
        { family: "Ajani", given: "Jaffer A." },
      ],
      "container-title": ["Journal of Clinical Oncology"],
      published: { "date-parts": [[2025, 6, 1]] },
      type: "journal-article",
      abstract: rawAbstract,
    },
  });

  expect(article).toMatchObject({
    pmid: "",
    pmcid: "",
    doi: "10.1200/jco.2025.43.16_suppl.4000",
    authors: "Kelly RJ, Ajani JA",
    journal: "Journal of Clinical Oncology",
    year: "2025",
    sourceKind: "abstract-only",
    externalUrls: { doi: "https://doi.org/10.1200/jco.2025.43.16_suppl.4000" },
    sections: [],
  });
  expect(article.abstract).toEqual([
    { id: "a0", heading: "Background", text: "CheckMate 577 showed DFS benefit." },
    { id: "a1", heading: "Results", text: "Median OS was 51.7 months (P = 0.04)." },
  ]);

  // Verify end-to-end persistence in articleCache + retrieval via articles:getArticle({ doi }).
  const { ctx, rpc } = cacheFixture();
  const saved = await upsertDoiOnlyArticle(paper.doi!, article, rpc);
  expect(saved).toMatchObject({
    key: "doi:10.1200/jco.2025.43.16_suppl.4000",
    doi: "10.1200/jco.2025.43.16_suppl.4000",
    sourceKind: "abstract-only",
    pdfStatus: "non-oa",
  });
  expect(saved.pmid).toBeUndefined();

  const served = await handlerOf(getArticle)(
    { ...ctx, runQuery: (_: unknown, args: object) => handlerOf(cache.read)(ctx, args) },
    { doi: "10.1200/JCO.2025.43.16_suppl.4000" },
  );
  expect(served).toEqual(article);

  // Without abstract, sourceKind is metadata-only.
  const metaOnly = buildDoiOnlyArticle(paper, {
    doi: paper.doi!,
    crossref: { DOI: paper.doi, title: ["Title only"], "container-title": ["JCO"], issued: { "date-parts": [[2025]] } },
  });
  expect(metaOnly.sourceKind).toBe("metadata-only");
  expect(metaOnly.abstract).toEqual([]);
});

test("resolveNoPmidPaper strictly verifies DOI matches across Europe PMC, PubMed ESearch, and Crossref", async () => {
  // 1. Europe PMC exact DOI match resolves to PMID, ignoring mismatched DOI records.
  const paperA: NoPmidPaperEntity = {
    entityId: "paper-cm057",
    doi: "10.1056/nejmoa1507643",
    title: "CheckMate 057",
    year: 2015,
  };
  const getEpmc: Download = async url => {
    if (url.includes("europepmc")) {
      return Buffer.from(
        JSON.stringify({
          resultList: {
            result: [
              { pmid: "99999999", doi: "10.1056/wrong-doi", title: "Wrong" },
              { pmid: "26412456", pmcid: "PMC5705936", doi: "10.1056/NEJMoa1507643", title: "Nivolumab vs Docetaxel" },
            ],
          },
        }),
      );
    }
  };
  const resA = await resolveNoPmidPaper(paperA, getEpmc);
  expect(resA).toMatchObject({
    kind: "resolved-pmid",
    pmid: "26412456",
    pmcid: "PMC5705936",
    matchSource: "europepmc-doi",
  });

  // 2. PubMed ESearch fallback verifies DOI on returned PubMed record.
  const getEsearch: Download = async url => {
    if (url.includes("DOI:")) return Buffer.from(JSON.stringify({ resultList: { result: [] } }));
    if (url.includes("esearch.fcgi")) {
      return Buffer.from(JSON.stringify({ esearchresult: { idlist: ["11111", "22222"] } }));
    }
    if (url.includes("EXT_ID:11111")) {
      return Buffer.from(JSON.stringify({ resultList: { result: [{ pmid: "11111", doi: "10.1056/other" }] } }));
    }
    if (url.includes("EXT_ID:22222")) {
      return Buffer.from(
        JSON.stringify({ resultList: { result: [{ pmid: "22222", doi: "10.1056/NEJMoa1507643", title: "Matched" }] } }),
      );
    }
  };
  const resFallback = await resolveNoPmidPaper(paperA, getEsearch);
  expect(resFallback).toMatchObject({
    kind: "resolved-pmid",
    pmid: "22222",
    matchSource: "pubmed-esearch-doi",
  });

  // 3. Genuine DOI-only paper falls back to verified Crossref work.
  const paperB: NoPmidPaperEntity = {
    entityId: "paper-asco",
    doi: "10.1200/jco.2025.43.16_suppl.4000",
    title: "ASCO Abstract",
    year: 2025,
  };
  const getCrossref: Download = async url => {
    if (url.includes("europepmc")) return Buffer.from(JSON.stringify({ resultList: { result: [] } }));
    if (url.includes("esearch.fcgi")) return Buffer.from(JSON.stringify({ esearchresult: { idlist: [] } }));
    if (url.includes("api.crossref.org")) {
      return Buffer.from(
        JSON.stringify({
          message: {
            DOI: "10.1200/JCO.2025.43.16_suppl.4000",
            title: ["ASCO Meeting Abstract"],
            "container-title": ["Journal of Clinical Oncology"],
            published: { "date-parts": [[2025]] },
          },
        }),
      );
    }
  };
  const resB = await resolveNoPmidPaper(paperB, getCrossref);
  expect(resB.kind).toBe("doi-only");
  if (resB.kind === "doi-only") {
    expect(resB.source).toBe("crossref");
    expect(resB.article.sourceKind).toBe("metadata-only");
    expect(resB.article.doi).toBe("10.1200/jco.2025.43.16_suppl.4000");
  }

  // 4. Mismatched Crossref DOI is rejected as unresolvable.
  const getBadCrossref: Download = async url => {
    if (url.includes("api.crossref.org")) {
      return Buffer.from(JSON.stringify({ message: { DOI: "10.9999/different", title: ["Wrong"] } }));
    }
    return Buffer.from(JSON.stringify({ resultList: { result: [] }, esearchresult: { idlist: [] } }));
  };
  expect((await resolveNoPmidPaper(paperB, getBadCrossref)).kind).toBe("unresolvable");
});

test("Case C no-DOI resolution verifies exact author+title, rejects commentaries and false positives", async () => {
  const huggins: NoPmidPaperEntity = {
    entityId: "paper-huggins-1941",
    title:
      "Huggins and Hodges 1941: the effect of castration, of oestrogen and of androgen injection on serum phosphatases in metastatic carcinoma of the prostate",
    aka: ["Studies on prostatic cancer. I."],
    authors: "Huggins C, Hodges CV.",
    year: 1941,
    journal: "Cancer Research",
    links: [
      { label: "Cancer Research commentary on Huggins and Hodges (Nelson, 2016)", url: "https://pubmed.ncbi.nlm.nih.gov/26773095/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/4625049/" },
    ],
  };

  expect(
    matchesTitleAndAuthors(
      huggins,
      {
        title:
          "Studies on prostatic cancer. I. The effect of castration, of estrogen and androgen injection on serum phosphatases in metastatic carcinoma of the prostate.",
        authorString: "Huggins C, Hodges CV.",
        pubYear: "1972",
      },
      { allowReprintYear: true },
    ),
  ).toBe(true);

  expect(
    matchesTitleAndAuthors(
      huggins,
      {
        title: "Commentary on Huggins and Hodges 1941",
        authorString: "Nelson WG.",
        pubYear: "2016",
      },
      { allowReprintYear: true },
    ),
  ).toBe(false);

  const getNoDoi: Download = async url => {
    if (url.includes("EXT_ID:4625049")) {
      return Buffer.from(
        JSON.stringify({
          resultList: {
            result: [
              {
                pmid: "4625049",
                doi: "10.3322/canjclin.22.4.232",
                title:
                  "Studies on prostatic cancer. I. The effect of castration, of estrogen and androgen injection on serum phosphatases in metastatic carcinoma of the prostate.",
                authorString: "Huggins C, Hodges CV.",
                pubYear: "1972",
                journalInfo: { journal: { title: "CA: a cancer journal for clinicians" } },
              },
            ],
          },
        }),
      );
    }
    return Buffer.from(JSON.stringify({ resultList: { result: [] } }));
  };

  const resolved = await resolveNoPmidPaper(huggins, getNoDoi);
  expect(resolved).toMatchObject({
    kind: "resolved-pmid",
    pmid: "4625049",
    doi: "10.3322/canjclin.22.4.232",
    matchSource: "entity-pubmed-link-verified",
  });

  const unindexed: NoPmidPaperEntity = {
    entityId: "paper-ballo-2022",
    title: "Free anticancer drugs in Mali: factors limiting availability at the University Teaching Hospital Point G",
    authors: "Ballo M, Guindo AA, Traoré MS, et al.",
    year: 2022,
    journal: "Health Sciences and Disease",
  };
  expect((await resolveNoPmidPaper(unindexed, getNoDoi)).kind).toBe("unresolvable");
});

test("processNoPmidPaper never overwrites cached PMIDs, backfills new PMIDs, caches DOI-only idempotently, and honors dryRun", async () => {
  const { rows, rpc, post } = cacheFixture();
  const pdf = Buffer.alloc(4096);
  pdf.write("%PDF-1.7");
  const xml = Buffer.from(
    `<article><front><article-meta><article-id pub-id-type="pmid">55555</article-id><article-id pub-id-type="pmcid">PMC555</article-id><title-group><article-title>New Paper</article-title></title-group></article-meta></front><body><sec><title>Results</title><p>Full text.</p></sec></body></article>`,
  );
  const get: Download = async url => {
    if (url.includes("EXT_ID:55555")) {
      return Buffer.from(
        JSON.stringify({
          resultList: {
            result: [
              {
                pmid: "55555",
                pmcid: "PMC555",
                doi: "10.1056/new555",
                isOpenAccess: "Y",
                title: "New Paper",
                abstractText: "Abstract.",
                fullTextUrlList: {
                  fullTextUrl: [{ documentStyle: "pdf", availabilityCode: "OA", url: "https://example.org/555.pdf" }],
                },
              },
            ],
          },
        }),
      );
    }
    if (url.endsWith("/fullTextXML")) return xml;
    if (url.endsWith("/555.pdf")) return pdf;
  };

  // Seed one already-cached PMID row.
  const seeded = new Map<string, ArticleStatus>([
    ["11111", { key: "11111", pmid: "11111", doi: "10.1056/existing", sourceKind: "pmc-fulltext", pdfStatus: "stored" }],
  ]);
  const index = indexInventory(seeded);
  const services = { rpc, get, post, allowRemote: false };

  // 1. Existing PMID is NEVER touched.
  const existingOutcome = await processNoPmidPaper(
    { entityId: "e-existing", doi: "10.1056/existing", title: "Existing" },
    { kind: "resolved-pmid", entityId: "e-existing", pmid: "11111", doi: "10.1056/existing", matchSource: "europepmc-doi" },
    index,
    services,
  );
  expect(existingOutcome).toMatchObject({ action: "already-cached-pmid", pmid: "11111", cachedHasDoi: true });
  expect(rows).toHaveLength(0);

  // 2. Dry-run does not write.
  const dryOutcome = await processNoPmidPaper(
    { entityId: "e-new", doi: "10.1056/new555", title: "New Paper" },
    { kind: "resolved-pmid", entityId: "e-new", pmid: "55555", pmcid: "PMC555", doi: "10.1056/new555", matchSource: "europepmc-doi" },
    index,
    services,
    { dryRun: true },
  );
  expect(dryOutcome).toMatchObject({ action: "would-backfill-pmid", pmid: "55555" });
  expect(rows).toHaveLength(0);

  // 3. Live backfill of new PMID uploads XML + PDF and registers in index.
  const livePmidOutcome = await processNoPmidPaper(
    { entityId: "e-new", doi: "10.1056/new555", title: "New Paper" },
    { kind: "resolved-pmid", entityId: "e-new", pmid: "55555", pmcid: "PMC555", doi: "10.1056/new555", matchSource: "europepmc-doi" },
    index,
    services,
  );
  expect(livePmidOutcome).toMatchObject({
    action: "backfilled-pmid",
    pmid: "55555",
    pmcid: "PMC555",
    sourceKind: "pmc-fulltext",
    pdfStatus: "stored",
  });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ key: "55555", pmid: "55555", doi: "10.1056/new555" });

  // 4. DOI-only paper writes once and skips idempotently on second pass.
  const doiPaper: NoPmidPaperEntity = { entityId: "e-doi", doi: "10.1200/asco.1", title: "ASCO 1" };
  const doiArticle = buildDoiOnlyArticle(doiPaper, {
    doi: "10.1200/asco.1",
    crossref: { DOI: "10.1200/asco.1", title: ["ASCO 1"], abstract: "<jats:p>Body.</jats:p>" },
  });
  const firstDoi = await processNoPmidPaper(
    doiPaper,
    { kind: "doi-only", entityId: "e-doi", doi: "10.1200/asco.1", source: "crossref", article: doiArticle },
    index,
    services,
  );
  expect(firstDoi).toMatchObject({ action: "cached-doi", key: "doi:10.1200/asco.1", sourceKind: "abstract-only" });
  expect(rows).toHaveLength(2);

  const secondDoi = await processNoPmidPaper(
    doiPaper,
    { kind: "doi-only", entityId: "e-doi", doi: "10.1200/asco.1", source: "crossref", article: doiArticle },
    index,
    services,
  );
  expect(secondDoi).toMatchObject({ action: "already-cached-doi", cachedKey: "doi:10.1200/asco.1" });
  expect(rows).toHaveLength(2);

  const summary = summarizeInventory([
    { entityId: "e-existing", doi: "10.1056/existing", title: "Existing" },
    { entityId: "e-new", doi: "10.1056/new555", title: "New" },
    doiPaper,
    { entityId: "e-nodoi", title: "No DOI" },
  ], index);
  expect(summary).toMatchObject({
    totalExplorerArticles: 3,
    totalPmidKeyRows: 2,
    totalDoiKeyRows: 1,
    noPmidEntities: 4,
    withDoi: 3,
    withoutDoi: 1,
    cachedByDoi: 3,
    cachedViaPmidRow: 2,
    cachedViaDoiRow: 1,
    uncachedWithDoi: 0,
  });
});
