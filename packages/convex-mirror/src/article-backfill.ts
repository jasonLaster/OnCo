import { parseArgs } from "node:util";
import { buildArticle } from "../convex/lib/jats.js";
import { createRpcClient, isLoopbackUrl, loadConfig, mapPool, sha256Hex, type RpcClient } from "./client";
import {
  downloader,
  findPdf,
  fullText,
  metadata,
  pdfUrls,
  pmcHint,
  type Download,
  type Fetch,
  type Paper,
} from "./article-sources";

type Status = {
  key: string;
  pmid?: string;
  pmcid?: string;
  sourceKind?: "pmc-fulltext" | "abstract-only" | "metadata-only";
  pdfStatus?: "stored" | "unavailable" | "non-oa" | "error";
  pdfStorageId?: string;
  xmlStorageId?: string;
};
type Mode = { retryPdf?: boolean; retryFulltext?: boolean; onlyMissing?: boolean };

export async function extractedPapers(): Promise<Paper[]> {
  // Like explorer-sync, load the reasoning pools before reading paperResults.
  await import("../../../src/data/reasoning/index");
  const { paperResults } = await import("../../../src/data/paper-results");
  const ids: { [pmid: string]: Omit<Paper, "pmid"> } = (await import("../../../src/data/paper-ids.json")).default
    .ids;
  return Object.entries(paperResults)
    .filter(([pmid, rows]) => /^\d{1,10}$/.test(pmid) && rows.length)
    .map(([pmid, rows]) => {
      const hints = ids[pmid];
      const pmcid = hints?.pmcid || rows.map(row => pmcHint(row.source.url)).find(Boolean);
      return { ...hints, pmid, pmcid };
    });
}

export function shouldBackfill(row: Status | undefined, mode: Mode = {}) {
  if (mode.retryPdf) return !row?.pdfStorageId && (row?.pdfStatus === "unavailable" || row?.pdfStatus === "error");
  if (mode.retryFulltext) return !!row && (!row.xmlStorageId || row.sourceKind !== "pmc-fulltext");
  if (mode.onlyMissing === false) return true;
  return !row?.sourceKind || !row.pdfStatus || (row.pdfStatus === "stored" && !row.pdfStorageId);
}

export async function inventory(rpc: RpcClient) {
  const rows = new Map<string, Status>();
  let cursor: string | undefined;
  while (true) {
    const page = await rpc<{ rows: Status[]; isDone: boolean; continueCursor: string }>("articleBackfillStatus", {
      cursor,
    });
    for (const row of page.rows) rows.set(row.pmid || row.key, row);
    if (page.isDone) return rows;
    cursor = page.continueCursor;
  }
}

export function coverage(papers: Paper[], rows: Map<string, Status>) {
  const selected = papers.map(paper => rows.get(paper.pmid));
  return {
    total: papers.length,
    fulltext: selected.filter(row => row?.sourceKind === "pmc-fulltext").length,
    abstractOnly: selected.filter(row => row?.sourceKind === "abstract-only").length,
    metadataOnly: selected.filter(row => row?.sourceKind === "metadata-only").length,
    pdfStored: selected.filter(row => row?.pdfStorageId).length,
    xmlStored: selected.filter(row => row?.xmlStorageId).length,
    nonOa: selected.filter(row => row?.pdfStatus === "non-oa").length,
    retryPdf: selected.filter(row => shouldBackfill(row, { retryPdf: true })).length,
    remaining: selected.filter(row => shouldBackfill(row)).length,
  };
}

type Services = { rpc: RpcClient; get: Download; post: Fetch; allowRemote?: boolean };

async function upload({ rpc, post, allowRemote }: Services, kind: "pdf" | "xml", bytes: Uint8Array<ArrayBuffer>) {
  const url = await rpc<string>("articleUploadUrl");
  if (!isLoopbackUrl(url) && (!allowRemote || new URL(url).protocol !== "https:"))
    throw Error("Unsafe upload URL");
  // Upload URLs are single-use. Never send the mirror token or replay a POST on timeout.
  const response = await post(url, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/" + kind },
    body: bytes,
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw Error("Storage upload failed");
  const { storageId } = await response.json();
  if (typeof storageId !== "string" || !storageId) throw Error("Missing storage ID");
  return { [kind + "StorageId"]: storageId, [kind + "Bytes"]: bytes.length, [kind + "Sha256"]: sha256Hex(bytes) };
}

export async function backfillPaper(paper: Paper, prior: Status | undefined, services: Services, mode: Mode = {}) {
  const { rpc, get } = services;
  const source = await metadata(paper, get);
  const { record } = source;
  const xml = mode.retryPdf ? undefined : await fullText(source, get);
  const article = buildArticle(record, xml?.parsed, record.pmcid);
  if (!article.title && !article.abstract.length && !article.sections.length) throw Error("Empty article");
  const row: Record<string, unknown> = {
    ...(mode.retryPdf && { pdfOnly: true }),
    key: paper.pmid,
    pmid: paper.pmid,
    sourceKind: article.sourceKind,
    payloadJson: JSON.stringify(article),
    ...(article.pmcid && { pmcid: article.pmcid }),
    ...(article.doi && { doi: article.doi }),
  };
  let xmlError = false;
  if (xml && !prior?.xmlStorageId) {
    try {
      Object.assign(row, await upload(services, "xml", xml.bytes));
    } catch {
      xmlError = true;
    }
  }
  if (!prior?.pdfStorageId && !mode.retryFulltext) {
    try {
      const pdf = await findPdf(source, get);
      if (pdf) {
        Object.assign(row, await upload(services, "pdf", pdf.bytes), {
          pdfStatus: "stored",
          pdfSourceUrl: pdf.url,
        });
      } else {
        row.pdfStatus = record.isOpenAccess === "N" && !pdfUrls(record).length ? "non-oa" : "unavailable";
      }
    } catch {
      row.pdfStatus = "error";
    }
  }
  const saved = await rpc<Status>("articleUpsert", row);
  return { saved, xmlError };
}

function positive(value: string) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw Error("Expected a positive integer");
  return n;
}

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    strict: true,
    options: {
      config: { type: "string" },
      "allow-remote": { type: "boolean" },
      workers: { type: "string", default: "4" },
      limit: { type: "string" },
      "only-missing": { type: "boolean", default: true },
      "retry-pdf": { type: "boolean" },
      "retry-fulltext": { type: "boolean" },
      pmids: { type: "string" },
      status: { type: "boolean" },
    },
  });
  const workers = positive(values.workers);
  const limit = values.limit === undefined ? undefined : positive(values.limit);
  const mode = {
    onlyMissing: values["only-missing"],
    retryPdf: values["retry-pdf"],
    retryFulltext: values["retry-fulltext"],
  };
  if (mode.retryPdf && mode.retryFulltext) throw Error("Choose one retry mode");
  const config = loadConfig(values.config);
  const allowRemote = values["allow-remote"];
  if (!config.local && (!allowRemote || new URL(config.site).protocol !== "https:")) {
    console.error("[backfill] Remote targets require HTTPS and --allow-remote");
    process.exitCode = 1;
    return;
  }
  const rpc = createRpcClient(config.site, config.token, "/mirror", { allowRemote });
  const papers = await extractedPapers();
  const rows = await inventory(rpc);
  if (values.status) {
    console.log(JSON.stringify(coverage(papers, rows)));
    return;
  }
  const requested = values.pmids === undefined ? undefined : new Set(values.pmids.split(",").map(s => s.trim()));
  const selected = papers.filter(paper => !requested || requested.has(paper.pmid));
  if (requested && selected.length !== requested.size) throw Error("Unknown PMID");
  const work = selected.filter(paper => shouldBackfill(rows.get(paper.pmid), mode)).slice(0, limit);
  const start = performance.now();
  const services = { rpc, get: downloader(), post: fetch, allowRemote };
  let done = 0,
    fulltext = 0,
    abstract = 0,
    pdf = 0,
    nonOa = 0,
    unavailable = 0;
  const failed: string[] = [],
    xmlErrors: string[] = [],
    pdfErrors: string[] = [];
  const elapsed = () => ((performance.now() - start) / 1000).toFixed(1);
  await mapPool(work, workers, async paper => {
    try {
      const { saved, xmlError } = await backfillPaper(paper, rows.get(paper.pmid), services, mode);
      rows.set(paper.pmid, saved);
      if (xmlError) xmlErrors.push(paper.pmid);
      if (saved.sourceKind === "pmc-fulltext") fulltext++;
      if (saved.sourceKind === "abstract-only") abstract++;
      if (saved.pdfStatus === "stored") pdf++;
      if (saved.pdfStatus === "non-oa") nonOa++;
      if (saved.pdfStatus === "unavailable") unavailable++;
      if (saved.pdfStatus === "error") pdfErrors.push(paper.pmid);
    } catch {
      failed.push(paper.pmid);
    }
    if (++done % 25 === 0 || done === work.length) {
      console.error(
        `[backfill] ${done}/${work.length} | fulltext=${fulltext} abstract=${abstract} | pdf=${pdf} non-oa=${nonOa} unavailable=${unavailable} err=${failed.length + pdfErrors.length + xmlErrors.length} | ${elapsed()}s`,
      );
    }
  });
  console.log(
    JSON.stringify({
      attempted: done,
      failed,
      xmlErrors,
      pdfErrors,
      seconds: Number(elapsed()),
      coverage: coverage(papers, rows),
    }),
  );
  if (failed.length || xmlErrors.length || pdfErrors.length) process.exitCode = 1;
}

if (import.meta.main)
  main().catch(() => {
    // RPC errors can contain response bodies, configuration or signed URLs.
    console.error("[backfill] Check CLI arguments, extracted PMIDs, configuration, mirror access and deployment.");
    process.exitCode = 1;
  });
