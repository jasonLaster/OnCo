import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "bun:test";
import { getFunctionName } from "convex/server";
import * as cache from "../convex/articleCache.js";
import { getArticle } from "../convex/articles.js";
import router from "../convex/http.js";
import {
  backfillPaper,
  coverage,
  inventory,
  loadPapers,
  poolBundleHints,
  resolveOverlayPaths,
  resolveScope,
  selectPapers,
  shouldBackfill,
} from "./article-backfill";
import {
  downloader,
  findPdf,
  fullText,
  metadata,
  pdfUrls,
  pmcHint,
  validPdf,
  type Download,
} from "./article-sources";
import { sha256Hex, type RpcClient } from "./client";

const pdf = Buffer.alloc(4096);
pdf.write("%PDF-1.7");
const record = {
  pmid: "123",
  pmcid: "PMC456",
  isOpenAccess: "Y",
  title: "Paper",
  abstractText: "Summary.",
  fullTextUrlList: {
    fullTextUrl: [{ documentStyle: "pdf", availabilityCode: "OA", url: "https://example.org/paper.pdf" }],
  },
};
const xml = Buffer.from(`<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
  <article-id pub-id-type="pmcid">PMC456</article-id><title-group><article-title>A &amp; B</article-title></title-group>
  </article-meta></front><body><sec><title>Results</title><p>Body.</p></sec></body></article>`);
const results = (item = record) => Buffer.from(JSON.stringify({ resultList: { result: [item] } }));
const get: Download = async url =>
  url.includes("/search?")
    ? results()
    : url.endsWith("/fullTextXML")
      ? xml
      : url.endsWith("/paper.pdf")
        ? pdf
        : undefined;

test("PDF signature, size and HTTP status are all required", () => {
  expect(validPdf(pdf)).toBe(true);
  expect(validPdf(pdf, 206)).toBe(false);
  expect(validPdf(pdf.subarray(0, 4095))).toBe(false);
  expect(validPdf(Buffer.from("<html>Verify</html>".padEnd(4096)))).toBe(false);
  const large = Buffer.alloc(40 * 1024 * 1024 + 1);
  large.write("%PDF-");
  expect(validPdf(large)).toBe(false);
  expect(validPdf(large.subarray(0, -1))).toBe(true);
});

test("bounded requests back off on 429/503, reject non-200 and skip oversized bodies", async () => {
  const delays: number[] = [];
  const status = [429, 503, 200, 206, 200];
  const fetchBytes = downloader(
    async () =>
      new Response(pdf, {
        status: status.shift(),
        headers: status.length ? {} : { "content-length": "999999999" },
      }),
    async ms => {
      delays.push(ms);
    },
  );
  const url = "https://example.org/paper.pdf";
  expect(await fetchBytes(url)).toEqual(pdf);
  expect(delays[1]).toBeGreaterThanOrEqual(750);
  expect(delays[3]).toBeGreaterThanOrEqual(1500);
  expect(await fetchBytes(url)).toBeUndefined();
  expect(await fetchBytes(url)).toBeUndefined();
});

test("repeated 503 outages trip a temporary per-host circuit breaker", async () => {
  let calls = 0;
  const fetchBytes = downloader(
    async () => {
      calls++;
      return new Response("503", { status: 503 });
    },
    async () => {},
    60_000,
  );
  const url = "https://outage.example.org/search";
  expect(await fetchBytes(url)).toBeUndefined();
  expect(await fetchBytes(url)).toBeUndefined();
  expect(calls).toBe(6);
  // Third call during cooldown returns immediately without hitting the host.
  expect(await fetchBytes(url)).toBeUndefined();
  expect(calls).toBe(6);
});

test("OA links are deduplicated and subscription links, unrelated IDs and unsafe URLs are ignored", () => {
  const link = record.fullTextUrlList.fullTextUrl[0];
  const urls = pdfUrls({
    ...record,
    fullTextUrlList: {
      fullTextUrl: [
        link,
        link,
        { ...link, documentStyle: "html", url: "https://example.org/html" },
        { ...link, availabilityCode: "S", url: "https://example.org/paid" },
        { ...link, url: "https://localhost/file" },
        { ...link, url: "http://example.org/unsafe" },
        { ...link, url: "https://europepmc.org/articles/PMC999?pdf=render" },
        { documentStyle: "pdf", site: "Europe_PMC", url: "https://europepmc.org/articles/PMC456?pdf=render" },
        { documentStyle: "pdf", availability: "Open access", url: "https://example.org/open" },
      ],
    },
  });
  expect(urls).toEqual([
    link.url,
    "https://europepmc.org/articles/PMC456?pdf=render",
    "https://example.org/open",
    "https://europepmc.org/backend/ptpmcrender.fcgi?accid=PMC456&blobtype=pdf",
  ]);
  expect(pmcHint("https://pmc.ncbi.nlm.nih.gov/articles/pmc456/")).toBe("PMC456");
  expect(pmcHint("https://europepmc.org/articles/PMC456?pdf=render")).toBe("PMC456");
  expect(pmcHint("https://example.org/PMC456")).toBeUndefined();
  expect(pmcHint("https://pmc.ncbi.nlm.nih.gov/articles/PMC456xyz")).toBeUndefined();
});

test("default resume, targeted retries, and coverage count extracted PMIDs only", async () => {
  const saved = {
    key: "123",
    sourceKind: "pmc-fulltext",
    pdfStatus: "stored",
    pdfStorageId: "p",
    xmlStorageId: "x",
  } as const;
  expect(shouldBackfill(undefined)).toBe(true);
  expect(shouldBackfill({ key: "123", sourceKind: "abstract-only" })).toBe(true);
  expect(shouldBackfill(saved)).toBe(false);
  expect(shouldBackfill(saved, { retryFulltext: true })).toBe(false);
  expect(shouldBackfill({ ...saved, xmlStorageId: undefined }, { retryFulltext: true })).toBe(true);
  for (const pdfStatus of ["non-oa", "unavailable", "error"] as const) {
    const row = { ...saved, pdfStorageId: undefined, pdfStatus };
    expect(shouldBackfill(row, { onlyMissing: true })).toBe(false);
    expect(shouldBackfill(row, { retryPdf: true })).toBe(pdfStatus !== "non-oa");
  }
  expect(shouldBackfill(undefined, { retryPdf: true })).toBe(false);
  const rpc = (async (op: string, { cursor }: { cursor?: string }) => {
    expect(op).toBe("articleBackfillStatus");
    return cursor
      ? { rows: [{ ...saved, key: "999" }], isDone: true }
      : { rows: [saved], isDone: false, continueCursor: "next" };
  }) as RpcClient;
  const rows = await inventory(rpc);
  expect(rows.size).toBe(2);
  expect(coverage([{ pmid: "123" }, { pmid: "555" }], rows)).toMatchObject({
    total: 2,
    remaining: 1,
    pdfStored: 1,
    xmlStored: 1,
  });
});

test("PubMed fallback verifies the citation, PMC Cloud verifies OA, and mismatched XML is discarded", async () => {
  const fallback: Download = async url => {
    if (url.includes("db=pubmed"))
      return Buffer.from(`<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>123</PMID>
      <Article><ArticleTitle>Example</ArticleTitle><Abstract><AbstractText Label="Results">Value &lt; 2.</AbstractText></Abstract>
      </Article></MedlineCitation><PubmedData><ArticleIdList><ArticleId IdType="pmc">PMC456</ArticleId>
      </ArticleIdList></PubmedData></PubmedArticle></PubmedArticleSet>`);
    if (url.endsWith(".json"))
      return Buffer.from(
        JSON.stringify({
          pmid: 123,
          pmcid: "PMC456",
          is_pmc_openaccess: true,
          pdf_url: "s3://pmc-oa-opendata/PMC456.1/PMC456.1.pdf?md5=abc",
        }),
      );
    if (url.endsWith("fullTextXML")) return Buffer.from(xml.toString().replace("123", "999"));
    if (url.includes("db=pmc")) return xml;
    if (url.endsWith("PMC456.1.pdf")) return pdf;
  };
  const source = await metadata({ pmid: "123" }, fallback);
  expect(source.record).toMatchObject({ title: "Example", isOpenAccess: "Y", pmcid: "PMC456" });
  expect((await fullText(source, fallback))?.bytes).toEqual(xml);
  expect((await findPdf(source, fallback))?.bytes).toEqual(pdf);
  const wrong = await metadata({ pmid: "999", pmcid: "PMC456", title: "Other" }, fallback);
  expect(wrong.record.pmcid).toBeUndefined();
  expect(await fullText(wrong, fallback)).toBeUndefined();
});

test("legacy PMC OA FTP links are fetched only over HTTPS", async () => {
  const found = await findPdf({ record, copy: undefined }, async url => {
    if (url.includes("oa.fcgi"))
      return Buffer.from('<link format="pdf" href="ftp://ftp.ncbi.nlm.nih.gov/pub/PMC456.pdf"/>');
    if (url === "https://ftp.ncbi.nlm.nih.gov/pub/PMC456.pdf") return pdf;
  });
  expect(found?.bytes).toBe(pdf);
});

// Convex exposes _handler at runtime but hides it from the public client types.
function handlerOf(fn: unknown) {
  return (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;
}

// Exercise the actual mutation/query handlers with an in-memory DB and storage.
function fixture() {
  const files = new Map();
  const deleted: string[] = [];
  const rows: Record<string, unknown>[] = [];
  const ctx = {
    db: {
      system: { get: async (_: string, id: string) => files.get(id) },
      query: () => ({
        withIndex: (index: string, filter: (q: { eq: (field: string, key: string) => boolean }) => boolean) => ({
          unique: async () =>
            rows.find(row =>
              filter({ eq: (field: string, key: string) => index === "by_" + field && row[field] === key }),
            ),
        }),
        paginate: async () => ({ page: rows, isDone: true, continueCursor: "" }),
      }),
      insert: async (_: string, row: object) => rows.push({ ...row, _id: rows.length }),
      patch: async (id: number, row: object) => {
        rows[id] = { ...rows[id], ...row };
      },
    },
    storage: {
      generateUploadUrl: async () => "http://localhost/upload",
      delete: async (id: string) => deleted.push(id),
      getUrl: async (id: string) => "https://example.org/" + id,
    },
  };
  const rpc = (async (op: keyof typeof cache, args = {}) => handlerOf(cache[op])(ctx, args)) as RpcClient;
  const post = async (url: string, init?: RequestInit) => {
    expect(url).toBe("http://localhost/upload");
    const bytes = init?.body as Uint8Array;
    const contentType = new Headers(init?.headers).get("content-type");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).has("Authorization")).toBe(false);
    const storageId = "file" + files.size;
    files.set(storageId, {
      size: bytes.length,
      sha256: Buffer.from(sha256Hex(bytes), "hex").toString("base64"),
      contentType,
    });
    return Response.json({ storageId });
  };
  return { ctx, rows, files, deleted, services: { get, post, rpc } };
}

test("backfill uploads exact XML and PDF, reads through either ID, and preserves both through cache refresh", async () => {
  const { ctx, rows, services } = fixture();
  const { saved } = await backfillPaper({ pmid: "123" }, undefined, services);
  expect(saved).toMatchObject({ pdfStatus: "stored", xmlStorageId: "file0", pdfStorageId: "file1" });
  expect(rows[0]).toMatchObject({
    xmlBytes: xml.length,
    xmlSha256: sha256Hex(xml),
    pdfBytes: pdf.length,
    pdfSha256: sha256Hex(pdf),
    pdfSourceUrl: "https://example.org/paper.pdf",
    sourceKind: "pmc-fulltext",
  });
  const payload = JSON.parse(rows[0].payloadJson);
  expect(payload.sections[0].blocks[0].text).toBe("Body.");
  await handlerOf(cache.write)(ctx, {
    key: "123",
    pmcid: "PMC456",
    payloadJson: JSON.stringify({ ...payload, title: "Updated" }),
  });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ pdfStorageId: "file1", xmlStorageId: "file0" });
  const article = await handlerOf(getArticle)(
    { ...ctx, runQuery: (_: unknown, args: object) => handlerOf(cache.read)(ctx, args) },
    { pmcid: "PMC456" },
  );
  expect(article).toMatchObject({
    title: "Updated",
    pdfUrl: "https://example.org/file1",
    pdfStatus: "stored",
    pdfBytes: 4096,
  });
  expect(rows[0].payloadJson).not.toContain("pdfUrl");
});

test("idempotent upserts verify storage and delete only superseded objects", async () => {
  const { ctx, rows, services, files, deleted } = fixture();
  await backfillPaper({ pmid: "123" }, undefined, services);
  const { key, pmid, sourceKind, payloadJson, pdfBytes, pdfSha256 } = rows[0];
  const args = { key, pmid, sourceKind, payloadJson, pdfBytes, pdfSha256, pdfStorageId: "new" };
  files.set("new", files.get("file1"));
  await expect(handlerOf(cache.articleUpsert)(ctx, { ...args, pdfBytes: 1 })).rejects.toThrow(
    "Invalid article file",
  );
  await handlerOf(cache.articleUpsert)(ctx, args);
  await handlerOf(cache.articleUpsert)(ctx, args);
  expect(deleted).toEqual(["file1"]);
  expect(rows[0]).toMatchObject({ pdfStorageId: "new", xmlStorageId: "file0" });
});

test("legacy cache status stays small, failed PDF upload retains text, retry only fetches PDF and metadata", async () => {
  const { rows, services } = fixture();
  rows.push({
    _id: 0,
    key: "123",
    payloadJson: JSON.stringify({ pmid: "123", sourceKind: "abstract-only" }),
    fetchedAt: 1,
  });
  const legacy = (await inventory(services.rpc)).get("123");
  expect(legacy?.sourceKind).toBe("abstract-only");
  expect(legacy).not.toHaveProperty("payloadJson");
  const { saved } = await backfillPaper({ pmid: "123" }, legacy, {
    ...services,
    post: (url, init) =>
      init?.body === pdf ? Promise.resolve(new Response(null, { status: 503 })) : services.post(url, init),
  });
  expect(saved).toMatchObject({ pdfStatus: "error", sourceKind: "pmc-fulltext", xmlStorageId: "file0" });
  const before = rows[0].payloadJson;
  const urls: string[] = [];
  await backfillPaper(
    { pmid: "123" },
    saved,
    {
      ...services,
      get: url => {
        urls.push(url);
        return get(url);
      },
    },
    { retryPdf: true },
  );
  expect(urls.length).toBe(2);
  expect(rows[0].payloadJson).toBe(before);
  expect(rows[0].pdfStatus).toBe("stored");
});

test("closed paper stays abstract-only without probing the publisher", async () => {
  const { services } = fixture();
  const urls: string[] = [];
  const { saved } = await backfillPaper({ pmid: "123" }, undefined, {
    ...services,
    get: async url => {
      urls.push(url);
      return results({ ...record, isOpenAccess: "N", fullTextUrlList: { fullTextUrl: [] } });
    },
  });
  expect(saved).toMatchObject({ sourceKind: "abstract-only", pdfStatus: "non-oa" });
  expect(urls).toHaveLength(1);
});

test("mirror dispatch requires a valid token for all three operations", async () => {
  const old = process.env.ONCO_MIRROR_TOKEN;
  const handler = handlerOf(router.lookup("/mirror", "POST")![0]);
  try {
    process.env.ONCO_MIRROR_TOKEN = "x".repeat(40);
    for (const op of ["articleUploadUrl", "articleBackfillStatus", "articleUpsert"]) {
      const run = async (ref: Parameters<typeof getFunctionName>[0]) => getFunctionName(ref);
      const request = (authorization: string) =>
        handler(
          { runQuery: run, runMutation: run },
          new Request("http://localhost/mirror", {
            method: "POST",
            headers: { authorization },
            body: JSON.stringify({ op, args: {} }),
          }),
        );
      expect((await request("")).status).toBe(401);
      expect(await (await request("Bearer " + process.env.ONCO_MIRROR_TOKEN)).json()).toBe("articleCache:" + op);
    }
  } finally {
    if (old === undefined) delete process.env.ONCO_MIRROR_TOKEN;
    else process.env.ONCO_MIRROR_TOKEN = old;
  }
});

test("metadata-only fallback and unavailable PDF can recover XML without touching PDF state", async () => {
  const { rows, services } = fixture();
  const paper = { pmid: "123", title: "Indexed title" };
  const { saved } = await backfillPaper(paper, undefined, { ...services, get: async () => undefined });
  expect(saved).toMatchObject({ sourceKind: "metadata-only", pdfStatus: "unavailable" });
  const urls: string[] = [];
  await backfillPaper(
    paper,
    saved,
    {
      ...services,
      get: url => {
        urls.push(url);
        return get(url);
      },
    },
    { retryFulltext: true },
  );
  expect(urls.length).toBe(2);
  expect(rows[0]).toMatchObject({ sourceKind: "pmc-fulltext", pdfStatus: "unavailable", xmlStorageId: "file0" });
});

test("a sign-in page cannot be attached as a PDF, and an XML upload failure leaves parsed text intact", async () => {
  const { rows, services } = fixture();
  const { saved, xmlError } = await backfillPaper({ pmid: "123" }, undefined, {
    ...services,
    get: async url => (url.includes("pdf") ? Buffer.from("<html>Sign in</html>".padEnd(6000)) : get(url)),
    post: async () => new Response(null, { status: 500 }),
  });
  expect(xmlError).toBe(true);
  expect(saved).toMatchObject({ sourceKind: "pmc-fulltext", pdfStatus: "unavailable" });
  expect(rows[0].pdfStorageId).toBeUndefined();
  expect(rows[0].xmlStorageId).toBeUndefined();
});

test("resolveScope keeps extracted default, maps --all-papers, and rejects invalid combinations", () => {
  expect(resolveScope({})).toBe("extracted");
  expect(resolveScope({ scope: "extracted" })).toBe("extracted");
  expect(resolveScope({ scope: "corpus-papers" })).toBe("corpus-papers");
  expect(resolveScope({ scope: "all" })).toBe("all");
  expect(resolveScope({ allPapers: true })).toBe("all");
  expect(resolveScope({ allPapers: true, scope: "all" })).toBe("all");
  expect(() => resolveScope({ allPapers: true, scope: "extracted" })).toThrow("Cannot combine --all-papers");
  expect(() => resolveScope({ allPapers: true, scope: "corpus-papers" })).toThrow("Cannot combine --all-papers");
  expect(() => resolveScope({ scope: "unknown" })).toThrow("Expected --scope");
});

test("selectPapers partitions extracted and corpus-papers cleanly and carries entity and paper-ids hints", () => {
  const paperResults = {
    "100": [{ source: { url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC100/" } }],
    "200": [{ source: { url: "https://example.org/200" } }],
    "999": [],
    notapmid: [{ source: { url: "https://example.org/bad" } }],
  };
  const ids = {
    "100": { title: "Extracted Title", doi: "10.1000/100" },
    "300": { title: "Indexed 300", year: 2022, journal: "JCO", doi: "10.1000/300" },
  };
  const entities = [
    { kind: "drug", pmid: "777", name: "Not a paper" },
    { kind: "paper", pmid: "100", doi: "10.1000/entity100", name: "Entity 100" },
    {
      kind: "paper",
      pmid: "200",
      doi: "10.1000/200",
      pubmedIndex: { pmid: "200", pmcid: "PMC200" },
      name: "Entity 200",
    },
    {
      kind: "paper",
      pmid: "300",
      name: "Fallback Entity Title",
      year: 2021,
      journal: "Lancet",
      pubmedIndex: { pmid: "300", pmcid: "PMC300", doi: "10.1000/alt300" },
    },
    {
      kind: "paper",
      name: "PubMedIndex Only PMID",
      year: 2024,
      journal: "NEJM",
      pubmedIndex: { pmid: "400", doi: "10.1000/400" },
      reading: { url: "https://europepmc.org/articles/PMC400" },
    },
    {
      kind: "paper",
      pmid: "500",
      name: "Sources Hint Paper",
      doi: "10.1000/500",
      sources: [{ url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC500/" }],
    },
    { kind: "paper", pmid: "500", name: "Duplicate PMID ignored" },
    { kind: "paper", pmid: "bad-pmid", name: "Invalid PMID ignored" },
    { kind: "paper", name: "No PMID ignored" },
  ];

  const extracted = selectPapers("extracted", { paperResults, ids, entities });
  expect(extracted.map(p => p.pmid)).toEqual(["100", "200"]);
  expect(extracted[0]).toMatchObject({ pmid: "100", pmcid: "PMC100", doi: "10.1000/100" });
  expect(extracted[1]).toMatchObject({ pmid: "200", pmcid: undefined });

  const corpusOnly = selectPapers("corpus-papers", { paperResults, ids, entities });
  expect(corpusOnly.map(p => p.pmid)).toEqual(["300", "400", "500"]);
  expect(corpusOnly[0]).toMatchObject({
    pmid: "300",
    pmcid: "PMC300",
    doi: "10.1000/300",
    title: "Indexed 300",
    year: 2022,
    journal: "JCO",
  });
  expect(corpusOnly[1]).toMatchObject({
    pmid: "400",
    pmcid: "PMC400",
    doi: "10.1000/400",
    title: "PubMedIndex Only PMID",
    year: 2024,
    journal: "NEJM",
  });
  expect(corpusOnly[2]).toMatchObject({
    pmid: "500",
    pmcid: "PMC500",
    doi: "10.1000/500",
    title: "Sources Hint Paper",
  });

  const all = selectPapers("all", { paperResults, ids, entities });
  expect(all.map(p => p.pmid)).toEqual(["100", "200", "300", "400", "500"]);
  expect(all[1]).toMatchObject({ pmid: "200", pmcid: "PMC200", doi: "10.1000/200" });
});

test("DOI-only articles upsert, summarize without pmid, lookup by doi:, upgrade on PMID, and serve getArticle from cache", async () => {
  const { ctx, rows } = fixture();
  const payload = {
    doi: "10.1056/NEJMoa2400001",
    title: "DOI-only Trial Report",
    sourceKind: "abstract-only",
    abstract: "Abstract text.",
  };

  // Must require at least one of pmid, pmcid, or doi.
  await expect(
    handlerOf(cache.articleUpsert)(ctx, {
      key: "doi:10.1056/nejmoa2400001",
      sourceKind: "abstract-only",
      payloadJson: JSON.stringify(payload),
    }),
  ).rejects.toThrow("Article requires pmid, pmcid, or doi");

  // Case-insensitive DOI matching and key normalization.
  const saved = await handlerOf(cache.articleUpsert)(ctx, {
    key: "doi:10.1056/nejmoa2400001",
    doi: "10.1056/NEJMoa2400001",
    sourceKind: "abstract-only",
    payloadJson: JSON.stringify(payload),
  });
  expect(saved).toMatchObject({
    key: "doi:10.1056/nejmoa2400001",
    doi: "10.1056/nejmoa2400001",
    sourceKind: "abstract-only",
  });
  expect((saved as { pmid?: string }).pmid).toBeUndefined();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    key: "doi:10.1056/nejmoa2400001",
    doi: "10.1056/nejmoa2400001",
  });

  // Identity mismatch on wrong DOI is rejected.
  await expect(
    handlerOf(cache.articleUpsert)(ctx, {
      key: "doi:10.1056/nejmoa2400001",
      doi: "10.1056/other",
      sourceKind: "abstract-only",
      payloadJson: JSON.stringify(payload),
    }),
  ).rejects.toThrow("Article identity mismatch");

  // Read by doi: key (mixed-case input) resolves cached row.
  const found = await handlerOf(cache.read)(ctx, { key: "doi:10.1056/NEJMoa2400001" });
  expect(found).toMatchObject({ payloadJson: JSON.stringify(payload) });

  // getArticle({ doi }) hits cache directly without upstream fetches.
  const cached = await handlerOf(getArticle)(
    { ...ctx, runQuery: (_: unknown, args: object) => handlerOf(cache.read)(ctx, args) },
    { doi: "https://doi.org/10.1056/NEJMoa2400001" },
  );
  expect(cached).toMatchObject({ title: "DOI-only Trial Report", doi: "10.1056/NEJMoa2400001" });

  // When a PMID arrives for the same DOI, existing row upgrades in place and by_doi lookup still resolves it!
  const upgraded = await handlerOf(cache.articleUpsert)(ctx, {
    key: "39123456",
    pmid: "39123456",
    doi: "10.1056/NEJMoa2400001",
    sourceKind: "abstract-only",
    payloadJson: JSON.stringify({ ...payload, pmid: "39123456" }),
  });
  expect(rows).toHaveLength(1);
  expect(upgraded).toMatchObject({ key: "39123456", pmid: "39123456", doi: "10.1056/nejmoa2400001" });
  const viaDoiIndex = await handlerOf(cache.read)(ctx, { key: "doi:10.1056/nejmoa2400001" });
  expect(viaDoiIndex).not.toBeNull();
  expect(JSON.parse((viaDoiIndex as { payloadJson: string }).payloadJson).pmid).toBe("39123456");
});

test("resolveOverlayPaths and poolBundleHints merge pool-bundle paper metadata without overriding base hints", () => {
  expect(resolveOverlayPaths("a.json, b.json", "b.json, c.json")).toEqual(["b.json", "c.json", "a.json"]);
  expect(resolveOverlayPaths(undefined, "")).toEqual([]);

  const hints = poolBundleHints(
    [
      {
        entities: [
          {
            kind: "paper",
            pmid: "99990001",
            doi: "10.1000/bundle-1",
            name: "Bundle Trial Paper",
            year: 2026,
            journal: "NEJM",
            links: [{ url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9999001/" }],
          },
          {
            kind: "paper",
            pmid: "99990002",
            doi: "10.1000/should-not-override",
            name: "Bundle Title",
            reading: { pmcid: "PMC9999002" },
          },
          { kind: "trial", name: "Ignored non-paper" },
        ],
      },
    ],
    {
      "99990002": { doi: "10.1000/base-wins", year: 2025 },
    },
  );

  expect(hints["99990001"]).toMatchObject({
    pmcid: "PMC9999001",
    doi: "10.1000/bundle-1",
    title: "Bundle Trial Paper",
    year: 2026,
    journal: "NEJM",
  });
  expect(hints["99990002"]).toMatchObject({
    pmcid: "PMC9999002",
    doi: "10.1000/base-wins",
    title: "Bundle Title",
    year: 2025,
  });
});

test("loadPapers overlays pool bundles for extracted scope and excludes papers without results", async () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-article-backfill-bundle-"));
  try {
    const bundlePath = join(dir, "pool-9999.json");
    writeFileSync(
      bundlePath,
      JSON.stringify({
        format: "onco-pool-bundle-v1",
        pool: "9999",
        wave: "90",
        entities: [
          {
            id: "paper-test-99990001",
            kind: "paper",
            name: "Extracted Bundle Paper",
            aka: [],
            tldr: "Summary.",
            summary: "Details.",
            asOf: "2026-12-21",
            links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9999001/" }],
            tags: [],
            related: [],
            cancers: [],
            sections: [],
            technologies: [],
            targets: [],
            drugs: [],
            companies: [],
            institutions: [],
            pathways: [],
            terms: [],
            trials: [],
            people: [],
            bottlenecks: [],
            keyPapers: [],
            journals: [],
            dependsOn: [],
            notes: [],
            pmid: "99990001",
            doi: "10.1000/test-99990001",
            year: 2026,
            journal: "JCO",
          },
          {
            id: "paper-test-99990002",
            kind: "paper",
            name: "No Results Paper",
            aka: [],
            tldr: "No cancer results.",
            summary: "Excluded.",
            asOf: "2026-12-21",
            links: [],
            tags: [],
            related: [],
            cancers: [],
            sections: [],
            technologies: [],
            targets: [],
            drugs: [],
            companies: [],
            institutions: [],
            pathways: [],
            terms: [],
            trials: [],
            people: [],
            bottlenecks: [],
            keyPapers: [],
            journals: [],
            dependsOn: [],
            notes: [],
            pmid: "99990002",
          },
        ],
        paperResults: {
          "99990001": [
            {
              id: "99990001-orr",
              population: "All patients",
              endpoint: "Objective response rate",
              estimate: "42%",
              source: {
                section: "full-text",
                url: "https://pubmed.ncbi.nlm.nih.gov/99990001/",
                quote: "Objective response rate was 42%.",
              },
            },
          ],
        },
      }),
    );

    const papers = await loadPapers("extracted", { overlayPaths: [bundlePath] });
    const included = papers.find(p => p.pmid === "99990001");
    const excluded = papers.find(p => p.pmid === "99990002");
    expect(included).toMatchObject({
      pmid: "99990001",
      pmcid: "PMC9999001",
      doi: "10.1000/test-99990001",
      title: "Extracted Bundle Paper",
      year: 2026,
      journal: "JCO",
    });
    expect(excluded).toBeUndefined();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
