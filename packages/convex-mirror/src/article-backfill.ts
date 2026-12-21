import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { convexEditionBase } from "../../../src/lib/convex-edition";
import { siteAuxObject } from "../../../src/lib/convex-site";
import { applyPoolBundles, loadPoolBundles, poolOverlayPaths } from "../../../src/lib/pool-bundle";
import { buildArticle } from "../convex/lib/jats.js";
import { createRpcClient, isLoopbackUrl, loadConfig, mapPool, REPO_ROOT, sha256Hex, type RpcClient } from "./client";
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

export type PaperScope = "extracted" | "corpus-papers" | "all";
export type PaperEntityLike = {
  kind: string;
  pmid?: string;
  doi?: string;
  name?: string;
  year?: number;
  journal?: string;
  pubmedIndex?: { pmid?: string; doi?: string; pmcid?: string };
  reading?: { pmcid?: string; url?: string };
  sources?: ReadonlyArray<{ url?: string }>;
  links?: ReadonlyArray<{ url?: string }>;
};
export type PaperResultRowLike = { source: { url?: string } };
export type PaperHints = { [pmid: string]: Omit<Paper, "pmid"> };

const PMID_RE = /^\d{1,10}$/;

function entityHints(entity: PaperEntityLike, hints?: Omit<Paper, "pmid">): Omit<Paper, "pmid"> {
  const pmcid =
    hints?.pmcid ||
    entity.pubmedIndex?.pmcid ||
    entity.reading?.pmcid ||
    pmcHint(entity.reading?.url) ||
    entity.sources?.map(s => pmcHint(s.url)).find(Boolean) ||
    entity.links?.map(s => pmcHint(s.url)).find(Boolean);
  return {
    ...hints,
    ...(pmcid && { pmcid }),
    doi: hints?.doi || entity.doi || entity.pubmedIndex?.doi,
    title: hints?.title || entity.name,
    year: hints?.year ?? entity.year,
    journal: hints?.journal || entity.journal,
  };
}

/** Combine comma-separated pool bundle paths from CLI `--pool-bundles` and `ONCO_POOL_OVERLAY`. */
export function resolveOverlayPaths(
  cliValue?: string,
  envValue: string | undefined = process.env.ONCO_POOL_OVERLAY,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const path of [...poolOverlayPaths(envValue), ...poolOverlayPaths(cliValue)]) {
    if (seen.has(path)) continue;
    seen.add(path);
    out.push(path);
  }
  return out;
}

/** Merge bibliographic hints (PMCID, DOI, title, year, journal) from overlaid pool bundles without clobbering existing hints. */
export function poolBundleHints(
  bundles: ReadonlyArray<{ entities?: ReadonlyArray<PaperEntityLike> }>,
  baseHints: PaperHints = {},
): PaperHints {
  const merged: PaperHints = { ...baseHints };
  for (const bundle of bundles) {
    for (const entity of bundle.entities ?? []) {
      if (entity.kind !== "paper") continue;
      const pmid = entity.pmid ?? entity.pubmedIndex?.pmid;
      if (!pmid || !PMID_RE.test(pmid)) continue;
      merged[pmid] = entityHints(entity, merged[pmid]);
    }
  }
  return merged;
}

export function resolveScope(options: { scope?: string; allPapers?: boolean }): PaperScope {
  if (options.allPapers) {
    if (options.scope !== undefined && options.scope !== "all") {
      throw Error("Cannot combine --all-papers with --scope " + options.scope);
    }
    return "all";
  }
  const scope = options.scope ?? "extracted";
  if (scope !== "extracted" && scope !== "corpus-papers" && scope !== "all") {
    throw Error("Expected --scope extracted|corpus-papers|all");
  }
  return scope;
}

export function selectPapers(
  scope: PaperScope,
  sources: {
    paperResults: Record<string, ReadonlyArray<PaperResultRowLike>>;
    ids: PaperHints;
    entities?: ReadonlyArray<PaperEntityLike>;
  },
): Paper[] {
  const extractedMap = new Map<string, Paper>();
  for (const [pmid, rows] of Object.entries(sources.paperResults)) {
    if (!PMID_RE.test(pmid) || !rows.length) continue;
    const hints = sources.ids[pmid];
    const pmcid = hints?.pmcid || rows.map(row => pmcHint(row.source.url)).find(Boolean);
    extractedMap.set(pmid, { ...hints, pmid, pmcid });
  }
  if (scope === "extracted") return [...extractedMap.values()];

  const corpusOnly: Paper[] = [];
  const seen = new Set<string>(extractedMap.keys());
  for (const entity of sources.entities ?? []) {
    if (entity.kind !== "paper") continue;
    const pmid = entity.pmid ?? entity.pubmedIndex?.pmid;
    if (!pmid || !PMID_RE.test(pmid)) continue;
    if (extractedMap.has(pmid)) {
      if (scope === "all") {
        const existing = extractedMap.get(pmid)!;
        const extra = entityHints(entity, sources.ids[pmid]);
        extractedMap.set(pmid, {
          ...extra,
          ...existing,
          pmcid: existing.pmcid || extra.pmcid,
          doi: existing.doi || extra.doi,
          title: existing.title || extra.title,
          year: existing.year ?? extra.year,
          journal: existing.journal || extra.journal,
        });
      }
      continue;
    }
    if (seen.has(pmid)) continue;
    seen.add(pmid);
    corpusOnly.push({ ...entityHints(entity, sources.ids[pmid]), pmid });
  }
  if (scope === "corpus-papers") return corpusOnly;
  return [...extractedMap.values(), ...corpusOnly];
}

function readOptionalPaperHints(root = REPO_ROOT): PaperHints {
  const file = join(root, "src", "data", "paper-ids.json");
  if (existsSync(file)) {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as { ids?: PaperHints };
    return parsed.ids ?? {};
  }
  if (root === REPO_ROOT) {
    try {
      return siteAuxObject<PaperHints>("paper-ids/ids");
    } catch {
      return {};
    }
  }
  return {};
}

export async function loadPapers(
  scope: PaperScope = "extracted",
  options: { overlayPaths?: string[] } = {},
): Promise<Paper[]> {
  const overlayPaths = options.overlayPaths ?? poolOverlayPaths();
  const baseIds = readOptionalPaperHints();
  const baseEdition = convexEditionBase();
  if (baseEdition) {
    const bundles = overlayPaths.length ? loadPoolBundles(overlayPaths) : [];
    const edition = bundles.length ? applyPoolBundles(baseEdition, bundles) : baseEdition;
    const ids = bundles.length ? poolBundleHints(bundles as ReadonlyArray<{ entities?: ReadonlyArray<PaperEntityLike> }>, baseIds) : baseIds;
    if (scope === "extracted") return selectPapers("extracted", { paperResults: edition.paperResults, ids });
    return selectPapers(scope, {
      paperResults: edition.paperResults,
      ids,
      entities: edition.entities as ReadonlyArray<PaperEntityLike>,
    });
  }
  // Fallback when ONCO_CONTENT_SOURCE=git is explicitly set.
  await import("../../../src/data/reasoning/index");
  const { paperResults } = await import("../../../src/data/paper-results");
  if (scope === "extracted") return selectPapers("extracted", { paperResults, ids: baseIds });
  const { graph } = await import("../../../src/lib/graph");
  return selectPapers(scope, { paperResults, ids: baseIds, entities: graph().entities });
}

export async function extractedPapers(): Promise<Paper[]> {
  return loadPapers("extracted");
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
      "pool-bundles": { type: "string" },
      status: { type: "boolean" },
      scope: { type: "string" },
      "all-papers": { type: "boolean" },
    },
  });
  const workers = positive(values.workers);
  const limit = values.limit === undefined ? undefined : positive(values.limit);
  const scope = resolveScope({ scope: values.scope, allPapers: values["all-papers"] });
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
  const overlayPaths = resolveOverlayPaths(values["pool-bundles"], process.env.ONCO_POOL_OVERLAY);
  const papers = await loadPapers(scope, { overlayPaths });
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
