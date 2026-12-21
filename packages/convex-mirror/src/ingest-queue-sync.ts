/**
 * Resumable Bun CLI that builds the pending-article ingestion queue and uploads it to Convex.
 *
 *   bun run packages/convex-mirror/src/ingest-queue-sync.ts [--config FILE] [--allow-remote] [--scan-dir DIR]
 *     [--resolve-metadata] [--dry-run] [--status]
 *
 * Sources, in order of precedence for one paper:
 *   1. extracted    PMIDs with results in `src/data/paper-results.ts`, with their result and claim counts and the
 *                   wave and pool that produced them (`docs/ingestion/ledger.jsonl`)
 *   2. research     `--scan-dir DIR`: public PMIDs, PMCIDs and DOIs read from the first 12 KB of `.md` and `.json`
 *                   files. Nothing else is kept: no file name, no path, no text. Not even in a log line.
 *   3. backlog      `src/data/paper-ids.json` PMIDs with no extracted result yet
 *
 * Every upload is idempotent (rows upsert by key, and a worker's progress is never pulled back), so an interrupted
 * run is resumed by running it again.
 */
import { execFileSync } from "node:child_process";
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { inventory } from "./article-backfill";
import { pmcHint } from "./article-sources";
import { byteBatches, createRpcClient, loadConfig, REPO_ROOT, type RpcClient } from "./client";

export type Bucket = "research-library" | "corpus-backlog" | "trial-report" | "trial-result" | "extracted";
export type QueueStatus = "pending" | "queued" | "in_progress" | "extracted" | "verified" | "skipped";

export type QueueRow = {
  key: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title: string;
  journal?: string;
  year?: number;
  sourceBucket: Bucket;
  priority: number;
  status: QueueStatus;
  hasFullText: boolean;
  hasPdf: boolean;
  articleCached: boolean;
  wave?: string;
  pool?: string;
  provider?: string;
  model?: string;
  resultsCount: number;
  claimsCount: number;
  cancerHint?: string;
  searchText: string;
  updatedAt: number;
};

export type Hint = { title?: string; year?: number; journal?: string; doi?: string; pmcid?: string };
export type Extracted = {
  resultsCount: number;
  claimsCount: number;
  pmcid?: string;
  wave?: string;
  pool?: string;
  provider?: string;
  model?: string;
  verifiedResults?: number;
};
export type Cached = { sourceKind?: string; pdfStorageId?: string; xmlStorageId?: string };
export type Scanned = { pmid?: string; pmcid?: string; doi?: string };
export type Corpus = {
  /** PMID -> counts and provenance, for every paper with at least one extracted result. */
  extracted: Map<string, Extracted>;
  /** PMID -> bibliographic hints, for every paper the corpus knows. */
  ids: Map<string, Hint>;
  /** DOI -> hints, for corpus papers that have no PMID. */
  dois: Map<string, Hint>;
};

const LABEL = /^[A-Za-z0-9._:-]{1,80}$/;
const label = (value: unknown) => (typeof value === "string" && LABEL.test(value) ? value : undefined);
const HEADER_BYTES = 12 * 1024;
const MAX_FILES = 50_000;

// ---------------------------------------------------------------------------------------------------------------
// Identifiers: the only thing the scanner is allowed to keep.

export function normalizeDoi(raw: string): string | undefined {
  let doi = raw
    .trim()
    .replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "")
    .toLowerCase();
  // Trailing punctuation belongs to the sentence; a closing bracket belongs to the DOI only when it is balanced.
  for (let previous = ""; previous !== doi; ) {
    previous = doi;
    doi = doi.replace(/[.,;:\]}>"']+$/, "");
    if (doi.endsWith(")") && (doi.match(/\(/g)?.length ?? 0) < (doi.match(/\)/g)?.length ?? 0)) doi = doi.slice(0, -1);
  }
  return /^10\.\d{4,9}\/\S{1,200}$/.test(doi) ? doi : undefined;
}

export function extractIds(text: string): { pmids: string[]; pmcids: string[]; dois: string[] } {
  const pmids = new Set<string>(),
    pmcids = new Set<string>(),
    dois = new Set<string>();
  for (const m of text.matchAll(/\bPMID\b["']?\s*[:=#]?\s*["']?(\d{4,9})\b/gi)) pmids.add(m[1]!);
  for (const m of text.matchAll(/pubmed(?:\.ncbi\.nlm\.nih\.gov)?\/(?:\?term=)?(\d{4,9})\b/gi)) pmids.add(m[1]!);
  for (const m of text.matchAll(/\bPMC(\d{4,9})\b/gi)) pmcids.add("PMC" + m[1]);
  for (const m of text.matchAll(/\b10\.\d{4,9}\/[^\s"'<>\]}]+/g)) {
    const doi = normalizeDoi(m[0]);
    if (doi) dois.add(doi);
  }
  return { pmids: [...pmids], pmcids: [...pmcids], dois: [...dois] };
}

function header(path: string): string {
  const fd = openSync(path, "r");
  try {
    const buffer = Buffer.alloc(HEADER_BYTES);
    return buffer.toString("utf8", 0, readSync(fd, buffer, 0, HEADER_BYTES, 0));
  } finally {
    closeSync(fd);
  }
}

/**
 * Walk a caller-supplied directory and keep only public identifiers. The result holds no path, file name or text;
 * a file naming exactly one PMID keeps its own PMCID and DOI with it, anything else yields loose identifiers.
 */
export function scanDirectory(dir: string): { papers: Scanned[]; filesRead: number } {
  const entries = readdirSync(dir, { recursive: true, withFileTypes: true });
  const byKey = new Map<string, Scanned>();
  let filesRead = 0;
  const add = (paper: Scanned) => {
    const key = paper.pmid ? "pmid:" + paper.pmid : paper.pmcid ? "pmc:" + paper.pmcid : "doi:" + paper.doi;
    byKey.set(key, { ...byKey.get(key), ...paper });
  };
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(?:md|json)$/i.test(entry.name) || filesRead >= MAX_FILES) continue;
    const parent = resolve(entry.parentPath).slice(resolve(dir).length);
    if (/(?:^|[\\/])(?:\.[^\\/]*|node_modules)(?:[\\/]|$)/.test(parent + "/" + entry.name)) continue;
    let text: string;
    try {
      text = header(resolve(entry.parentPath, entry.name));
    } catch {
      continue; // Unreadable file: skip it, and never say which one.
    }
    filesRead++;
    const { pmids, pmcids, dois } = extractIds(text);
    if (pmids.length === 1) {
      add({ pmid: pmids[0], ...(pmcids.length === 1 && { pmcid: pmcids[0] }), ...(dois.length === 1 && { doi: dois[0] }) });
    } else {
      for (const pmid of pmids) add({ pmid });
      for (const pmcid of pmcids) add({ pmcid });
      for (const doi of dois) add({ doi });
    }
  }
  return { papers: [...byKey.values()], filesRead };
}

// ---------------------------------------------------------------------------------------------------------------
// Public-title classification. Word boundaries throughout: a fragment must never match inside another word.

const CANCER_HINTS: [string, RegExp][] = [
  ["breast", /\b(?:breast|tnbc|her2)\b/i],
  ["lung", /\b(?:lung|nsclc|sclc|mesothelioma)\b/i],
  ["colorectal", /\b(?:colorectal|colon|rectal|rectum)\b/i],
  ["prostate", /\bprostate\b/i],
  ["ovarian", /\bovarian\b/i],
  ["pancreatic", /\bpancrea(?:tic|s)\b/i],
  ["gastric", /\b(?:gastric|gastro-?oesophageal|gastroesophageal|oesophageal|esophageal|stomach)\b/i],
  ["liver", /\b(?:hepatocellular|liver|biliary|cholangiocarcinoma)\b/i],
  ["kidney", /\b(?:renal|kidney)\b/i],
  ["bladder", /\b(?:bladder|urothelial)\b/i],
  ["melanoma", /\bmelanoma\b/i],
  ["lymphoma", /\blymphomas?\b/i],
  ["leukaemia", /\b(?:leuk(?:a)?emia|myelodysplastic)\b/i],
  ["myeloma", /\bmyeloma\b/i],
  ["brain", /\b(?:glioma|glioblastoma|brain)\b/i],
  ["thyroid", /\bthyroid\b/i],
  ["head-neck", /\b(?:head and neck|nasopharyngeal|oropharyngeal)\b/i],
  ["cervical", /\b(?:cervical|cervix)\b/i],
  ["endometrial", /\b(?:endometrial|uterine)\b/i],
  ["sarcoma", /\bsarcomas?\b/i],
];
export function cancerHintFor(title: string): string | undefined {
  return CANCER_HINTS.find(([, pattern]) => pattern.test(title))?.[0];
}
const TRIAL_REPORT = /\b(?:randomi[sz]ed|phase\s+(?:[1-3]|i{1,3})(?:\s*\/\s*(?:[1-3]|i{1,3}))?|clinical trial)\b/i;
export const isTrialReport = (title: string) => TRIAL_REPORT.test(title);

export function priorityFor(bucket: Bucket, fullTextKnown: boolean): number {
  if (bucket === "research-library") return fullTextKnown ? 100 : 80;
  if (bucket === "trial-report") return 75;
  // Rows of this bucket are built by scripts/trial-result-papers.ts, which ranks them by phase and recency.
  if (bucket === "trial-result") return 70;
  if (bucket === "corpus-backlog") return fullTextKnown ? 60 : 40;
  return 10;
}

// ---------------------------------------------------------------------------------------------------------------
// Row building.

const placeholder = (key: string) =>
  key.startsWith("pmid:") ? `PMID ${key.slice(5)} (title not resolved yet)` : `DOI ${key.slice(4)} (title not resolved yet)`;

function searchTextOf(row: Omit<QueueRow, "searchText">): string {
  return [row.title, row.pmid, row.pmcid, row.doi, row.journal, row.pool, row.wave, row.cancerHint]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 1900);
}

export type BuildInput = {
  corpus: Corpus;
  scanned?: Scanned[];
  cache?: Map<string, Cached>;
  /** Public metadata fetched from NCBI, by PMID. Fills only what the corpus does not already say. */
  resolved?: Map<string, Hint>;
  now?: number;
};

export function buildRows({ corpus, scanned = [], cache, resolved, now = Date.now() }: BuildInput): QueueRow[] {
  type Draft = { key: string; pmid?: string; pmcid?: string; doi?: string; bucket: Bucket };
  const drafts = new Map<string, Draft>();
  const pmcToPmid = new Map<string, string>();
  const doiToPmid = new Map<string, string>();
  for (const [pmid, hint] of corpus.ids) {
    if (hint.pmcid) pmcToPmid.set(hint.pmcid, pmid);
    if (hint.doi) doiToPmid.set(hint.doi.toLowerCase(), pmid);
  }
  for (const [pmid, info] of corpus.extracted) if (info.pmcid) pmcToPmid.set(info.pmcid, pmid);
  for (const [pmid, hint] of resolved ?? []) {
    if (hint.pmcid) pmcToPmid.set(hint.pmcid, pmid);
    if (hint.doi) doiToPmid.set(hint.doi.toLowerCase(), pmid);
  }

  for (const pmid of corpus.extracted.keys()) drafts.set("pmid:" + pmid, { key: "pmid:" + pmid, pmid, bucket: "extracted" });
  for (const [pmid, hint] of corpus.ids) {
    if (corpus.extracted.has(pmid)) continue;
    const bucket = hint.title && isTrialReport(hint.title) ? "trial-report" : "corpus-backlog";
    drafts.set("pmid:" + pmid, { key: "pmid:" + pmid, pmid, bucket });
  }
  for (const paper of scanned) {
    const pmid = paper.pmid ?? (paper.pmcid && pmcToPmid.get(paper.pmcid)) ?? (paper.doi && doiToPmid.get(paper.doi));
    const key = pmid ? "pmid:" + pmid : paper.doi ? "doi:" + paper.doi : undefined;
    if (!key) continue; // A bare PMCID with no known PMID cannot be keyed yet.
    const prior = drafts.get(key);
    if (prior?.bucket === "extracted") continue;
    drafts.set(key, {
      ...prior,
      key,
      ...(pmid && { pmid }),
      ...(paper.pmcid && { pmcid: paper.pmcid }),
      ...(paper.doi && { doi: paper.doi }),
      bucket: "research-library",
    });
  }

  const rows: QueueRow[] = [];
  for (const draft of drafts.values()) {
    const pmid = draft.pmid;
    const info = pmid ? corpus.extracted.get(pmid) : undefined;
    const hint: Hint = {
      ...(draft.doi ? corpus.dois.get(draft.doi) : undefined),
      ...(pmid ? corpus.ids.get(pmid) : undefined),
      ...Object.fromEntries(Object.entries(pmid ? (resolved?.get(pmid) ?? {}) : {}).filter(([k]) => !pmid || !corpus.ids.get(pmid)?.[k as keyof Hint])),
    };
    const cached = pmid ? cache?.get(pmid) : undefined;
    const pmcid = draft.pmcid ?? info?.pmcid ?? hint.pmcid;
    const doi = draft.doi ?? hint.doi?.toLowerCase();
    const title = hint.title?.trim() || placeholder(draft.key);
    const hasFullText = cached?.sourceKind === "pmc-fulltext" || !!cached?.xmlStorageId;
    const hasPdf = !!cached?.pdfStorageId;
    const cancerHint = hint.title ? cancerHintFor(hint.title) : undefined;
    const done = draft.bucket === "extracted";
    const verified = done && (info?.verifiedResults ?? 0) >= Math.max(1, info?.resultsCount ?? 0);
    const row: Omit<QueueRow, "searchText"> = {
      key: draft.key,
      ...(pmid && { pmid }),
      ...(pmcid && { pmcid }),
      ...(doi && { doi }),
      title,
      ...(hint.journal && { journal: hint.journal }),
      ...(hint.year && { year: hint.year }),
      sourceBucket: draft.bucket,
      priority: priorityFor(draft.bucket, hasFullText || !!pmcid),
      status: done ? (verified ? "verified" : "extracted") : "pending",
      hasFullText,
      hasPdf,
      articleCached: !!cached,
      ...(info?.wave && { wave: info.wave }),
      ...(info?.pool && { pool: info.pool }),
      ...(info?.provider && { provider: info.provider }),
      ...(info?.model && { model: info.model }),
      resultsCount: info?.resultsCount ?? 0,
      claimsCount: info?.claimsCount ?? 0,
      ...(cancerHint && { cancerHint }),
      updatedAt: now,
    };
    rows.push({ ...row, searchText: searchTextOf(row) });
  }
  return rows.sort((a, b) => b.priority - a.priority || a.key.localeCompare(b.key));
}

export function summarize(rows: QueueRow[], now = Date.now(), commit?: string) {
  const byStatus: Record<string, number> = {},
    byBucket: Record<string, number> = {};
  let fullTextReady = 0,
    pdfStored = 0,
    pendingFullText = 0;
  for (const row of rows) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    byBucket[row.sourceBucket] = (byBucket[row.sourceBucket] ?? 0) + 1;
    if (row.hasFullText) fullTextReady++;
    if (row.hasPdf) pdfStored++;
    if (row.hasFullText && row.status === "pending") pendingFullText++;
  }
  return {
    total: rows.length,
    byStatus,
    byBucket,
    fullTextReady,
    pdfStored,
    pendingFullText,
    updatedAt: now,
    ...(commit && { commit }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Public metadata from NCBI. Only PMIDs, PMCIDs and DOIs are ever sent.

export type Get = (url: string) => Promise<unknown>;
const ESUMMARY = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=";
const IDCONV = "https://pmc.ncbi.nlm.nih.gov/tools/idconv/api/v1/articles/?format=json&ids=";
const CHUNK = 200;

const chunks = <T>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

export function httpGet(pauseMs = 400): Get {
  return async url => {
    for (let attempt = 0; attempt < 4; attempt++) {
      await Bun.sleep(pauseMs * (attempt + 1)); // NCBI allows three requests a second without a key.
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (response.ok) return response.json();
      if (![429, 500, 502, 503, 504].includes(response.status)) throw Error("NCBI request failed");
    }
    throw Error("NCBI request failed");
  };
}

type Summary = { title?: string; source?: string; fulljournalname?: string; pubdate?: string; articleids?: { idtype: string; value: string }[] };
export async function resolveSummaries(pmids: string[], get: Get): Promise<Map<string, Hint>> {
  const out = new Map<string, Hint>();
  for (const batch of chunks(pmids, CHUNK)) {
    let json: { result?: Record<string, Summary | string[]> };
    try {
      json = (await get(ESUMMARY + batch.join(","))) as { result?: Record<string, Summary | string[]> };
    } catch {
      continue;
    }
    for (const pmid of batch) {
      const item = json.result?.[pmid] as Summary | undefined;
      if (!item?.title) continue;
      const year = Number(item.pubdate?.match(/\b(\d{4})\b/)?.[1]);
      const doi = item.articleids?.find(id => id.idtype === "doi")?.value;
      const pmcid = item.articleids?.find(id => id.idtype === "pmc")?.value;
      out.set(pmid, {
        title: item.title.trim(),
        ...((item.fulljournalname || item.source) && { journal: item.fulljournalname || item.source }),
        ...(year > 1800 && { year }),
        ...((doi && normalizeDoi(doi)) && { doi: normalizeDoi(doi) }),
        ...(pmcid && /^PMC\d{1,10}$/.test(pmcid) && { pmcid }),
      });
    }
  }
  return out;
}

type Conversion = { pmid?: string; pmcid?: string; doi?: string; status?: string };
export async function resolveIdentifiers(ids: string[], get: Get): Promise<Conversion[]> {
  const out: Conversion[] = [];
  // Keep URL length well below NCBI's GET limit when batching long DOIs.
  for (const batch of chunks(ids, 40)) {
    let json: { records?: Array<{ pmid?: string | number; pmcid?: string; doi?: string; status?: string }> };
    try {
      json = (await get(IDCONV + batch.map(encodeURIComponent).join(","))) as typeof json;
    } catch {
      continue;
    }
    for (const record of json.records ?? []) {
      if (record.status === "error") continue;
      const pmid = record.pmid !== undefined && /^\d{1,10}$/.test(String(record.pmid)) ? String(record.pmid) : undefined;
      const pmcid = typeof record.pmcid === "string" && /^PMC\d{1,10}$/i.test(record.pmcid) ? record.pmcid.toUpperCase() : undefined;
      const doi = typeof record.doi === "string" ? normalizeDoi(record.doi) : undefined;
      out.push({ ...(pmid && { pmid }), ...(pmcid && { pmcid }), ...(doi && { doi }) });
    }
  }
  return out;
}

/** Fill titles, journals, years, PMCIDs and DOIs for the papers the corpus does not describe yet. */
export async function resolveMetadata(
  corpus: Corpus,
  scanned: Scanned[],
  get: Get,
): Promise<{ resolved: Map<string, Hint>; scanned: Scanned[] }> {
  const scannedOut = scanned.map(paper => ({ ...paper }));
  // A DOI or PMCID with no PMID is looked up first; a hit gives it one.
  const loose = scannedOut.filter(paper => !paper.pmid);
  const ids = [...new Set(loose.flatMap(paper => [paper.doi, paper.pmcid].filter((id): id is string => !!id)))];
  if (ids.length) {
    const found = await resolveIdentifiers(ids, get);
    for (const paper of loose) {
      const hit = found.find(r => (paper.doi && r.doi?.toLowerCase() === paper.doi) || (paper.pmcid && r.pmcid === paper.pmcid));
      if (hit?.pmid) paper.pmid = hit.pmid;
      if (hit?.pmcid && !paper.pmcid) paper.pmcid = hit.pmcid;
    }
  }
  const wanted = new Set<string>();
  for (const pmid of corpus.extracted.keys()) if (!corpus.ids.get(pmid)?.title) wanted.add(pmid);
  for (const [pmid, hint] of corpus.ids) if (!hint.title) wanted.add(pmid);
  for (const paper of scannedOut) if (paper.pmid && !corpus.ids.get(paper.pmid)?.title) wanted.add(paper.pmid);
  const resolved = await resolveSummaries([...wanted], get);
  // PMCIDs decide full-text priority. Ask for every unextracted PMID that has none.
  const needPmc = [...corpus.ids.keys(), ...scannedOut.flatMap(p => (p.pmid ? [p.pmid] : []))].filter(
    pmid => !corpus.extracted.has(pmid) && !corpus.ids.get(pmid)?.pmcid && !resolved.get(pmid)?.pmcid,
  );
  for (const record of await resolveIdentifiers([...new Set(needPmc)], get)) {
    if (!record.pmid || !record.pmcid) continue;
    resolved.set(record.pmid, { ...resolved.get(record.pmid), pmcid: record.pmcid });
  }
  return { resolved, scanned: scannedOut };
}

// ---------------------------------------------------------------------------------------------------------------
// The corpus and the ledger.

type LedgerEvent = {
  event?: string;
  pool?: string;
  wave?: string;
  pmids?: string[];
  provider?: string;
  model?: string;
  verification?: { byPmid?: Record<string, number> };
};

/** Provenance per PMID from the ingestion ledger: the latest wave and pool, plus results the ledger verified. */
export function readLedger(text: string): Map<string, Pick<Extracted, "wave" | "pool" | "provider" | "model" | "verifiedResults">> {
  const out = new Map<string, Pick<Extracted, "wave" | "pool" | "provider" | "model" | "verifiedResults">>();
  const waveOfPool = new Map<string, string>();
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let e: LedgerEvent;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    const pool = label(e.pool);
    if (e.event === "assign" && pool && label(e.wave)) waveOfPool.set(pool, e.wave!);
    if ((e.event !== "assign" && e.event !== "run") || !Array.isArray(e.pmids)) continue;
    for (const pmid of e.pmids) {
      if (!/^\d{1,10}$/.test(pmid)) continue;
      const prior = out.get(pmid) ?? {};
      const verified = e.event === "run" ? (prior.verifiedResults ?? 0) + (e.verification?.byPmid?.[pmid] ?? 0) : prior.verifiedResults;
      out.set(pmid, {
        ...prior,
        ...(pool && { pool }),
        ...((label(e.wave) ?? (pool && waveOfPool.get(pool))) && { wave: label(e.wave) ?? waveOfPool.get(pool!) }),
        ...(label(e.provider) && { provider: label(e.provider) }),
        ...(label(e.model) && { model: label(e.model) }),
        ...(verified ? { verifiedResults: verified } : {}),
      });
    }
  }
  return out;
}

export async function loadCorpus(root = REPO_ROOT): Promise<Corpus> {
  // Like explorer-sync, load the reasoning graph first: it adds papers to paperResults.
  const { argumentGraph } = await import("../../../src/data/reasoning/index");
  const { paperResults } = await import("../../../src/data/paper-results");
  const paperIdsPath = resolve(root, "src/data/paper-ids.json");
  let file: { ids?: Record<string, Hint>; dois?: Record<string, Hint> } = { ids: {}, dois: {} };
  if (existsSync(paperIdsPath)) {
    file = JSON.parse(readFileSync(paperIdsPath, "utf8")) as {
      ids?: Record<string, Hint>;
      dois?: Record<string, Hint>;
    };
  } else if (root === REPO_ROOT) {
    try {
      const { paperIdsSnapshot } = await import("../../../src/data/paper-ids");
      file = paperIdsSnapshot();
    } catch {
      file = { ids: {}, dois: {} };
    }
  }
  const idsMap = new Map<string, Hint>(Object.entries(file.ids ?? {}));
  const doisMap = new Map<string, Hint>(
    Object.entries(file.dois ?? {}).map(([doi, hint]) => [doi.toLowerCase(), hint]),
  );
  if (idsMap.size === 0) {
    const { graph: loadSiteGraph } = await import("../../../src/lib/graph");
    for (const entity of loadSiteGraph().entities) {
      if (entity.kind !== "paper") continue;
      const pmid = entity.pmid ?? entity.pubmedIndex?.pmid;
      const doi = (entity.doi ?? entity.pubmedIndex?.doi)?.toLowerCase();
      const hint: Hint = {
        ...(entity.name && { title: entity.name }),
        ...(entity.journal && { journal: entity.journal }),
        ...(entity.year !== undefined && { year: entity.year }),
        ...(doi && { doi }),
        ...(entity.pubmedIndex?.pmcid && { pmcid: entity.pubmedIndex.pmcid }),
      };
      if (pmid && /^\d{1,10}$/.test(pmid) && !idsMap.has(pmid)) idsMap.set(pmid, hint);
      if (doi && !doisMap.has(doi)) doisMap.set(doi, hint);
    }
  }
  const graph = argumentGraph();
  const claimsOf = new Map<string, Set<string>>();
  for (const claim of graph.claims.values()) {
    for (const line of claim.evidence) {
      const pmid = line.result ? graph.results.get(line.result)?.pmid : undefined;
      if (!pmid) continue;
      (claimsOf.get(pmid) ?? claimsOf.set(pmid, new Set()).get(pmid)!).add(claim.id);
    }
  }
  const ledgerPath = resolve(root, "docs/ingestion/ledger.jsonl");
  const ledger = existsSync(ledgerPath) ? readLedger(readFileSync(ledgerPath, "utf8")) : new Map();
  const extracted = new Map<string, Extracted>();
  for (const [pmid, rows] of Object.entries(paperResults)) {
    if (!/^\d{1,10}$/.test(pmid) || !rows.length) continue;
    extracted.set(pmid, {
      resultsCount: rows.length,
      claimsCount: claimsOf.get(pmid)?.size ?? 0,
      pmcid: idsMap.get(pmid)?.pmcid ?? rows.map(row => pmcHint(row.source.url)).find(Boolean),
      ...ledger.get(pmid),
    });
  }
  return {
    extracted,
    ids: idsMap,
    dois: doisMap,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Upload.

export async function upload(rpc: RpcClient, rows: QueueRow[], summary: ReturnType<typeof summarize>, log = console.error) {
  const batches = byteBatches(rows, 100, 700_000);
  let inserted = 0,
    updated = 0,
    unchanged = 0;
  for (const [i, rows] of batches.entries()) {
    const result = await rpc<{ inserted: number; updated: number; unchanged: number }>("ingestQueueUpsertBatch", { rows });
    inserted += result.inserted;
    updated += result.updated;
    unchanged += result.unchanged;
    if ((i + 1) % 10 === 0 || i + 1 === batches.length) log(`[ingest-queue] ${i + 1}/${batches.length} batches`);
  }
  await rpc("ingestQueueSetSummary", summary);
  return { inserted, updated, unchanged };
}

export async function remoteStatus(rpc: RpcClient) {
  type Page = {
    summary?: ReturnType<typeof summarize> | null;
    rows: number;
    byStatus: Record<string, number>;
    byBucket: Record<string, number>;
    fullText: number;
    pdf: number;
    pendingFullText: number;
    isDone: boolean;
    continueCursor: string;
  };
  const totals = { rows: 0, byStatus: {} as Record<string, number>, byBucket: {} as Record<string, number>, fullText: 0, pdf: 0, pendingFullText: 0 };
  let summary: Page["summary"];
  let cursor: string | undefined;
  while (true) {
    const page = await rpc<Page>("ingestQueueStatus", { cursor });
    if (page.summary !== undefined) summary = page.summary;
    totals.rows += page.rows;
    totals.fullText += page.fullText;
    totals.pdf += page.pdf;
    totals.pendingFullText += page.pendingFullText;
    for (const [k, n] of Object.entries(page.byStatus)) totals.byStatus[k] = (totals.byStatus[k] ?? 0) + n;
    for (const [k, n] of Object.entries(page.byBucket)) totals.byBucket[k] = (totals.byBucket[k] ?? 0) + n;
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  return { summary: summary ?? null, counted: totals, consistent: summary?.total === totals.rows };
}

/**
 * Store the summary counted from the table itself. Buckets this sync does not build (trial-result rows come from
 * scripts/trial-result-papers.ts) stay in the counts the Explorer shows instead of vanishing after each upload.
 */
export async function recountSummary(rpc: RpcClient, now = Date.now(), commit?: string) {
  const { counted } = await remoteStatus(rpc);
  const summary = {
    total: counted.rows,
    byStatus: counted.byStatus,
    byBucket: counted.byBucket,
    fullTextReady: counted.fullText,
    pdfStored: counted.pdf,
    pendingFullText: counted.pendingFullText,
    updatedAt: now,
    ...(commit && { commit }),
  };
  await rpc("ingestQueueSetSummary", summary);
  return summary;
}

function commitSha(): string | undefined {
  try {
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
    return /^[a-f0-9]{40}$/.test(sha) ? sha : undefined;
  } catch {
    return undefined;
  }
}

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    strict: true,
    options: {
      config: { type: "string" },
      "allow-remote": { type: "boolean" },
      "scan-dir": { type: "string" },
      "resolve-metadata": { type: "boolean" },
      "dry-run": { type: "boolean" },
      status: { type: "boolean" },
    },
  });
  const allowRemote = values["allow-remote"];
  const live = !values["dry-run"];
  let rpc: RpcClient | undefined;
  if (live) {
    const config = loadConfig(values.config);
    if (!config.local && (!allowRemote || new URL(config.site).protocol !== "https:")) {
      console.error("[ingest-queue] Remote targets require HTTPS and --allow-remote");
      process.exitCode = 1;
      return;
    }
    rpc = createRpcClient(config.site, config.token, "/mirror", { allowRemote });
  }
  if (values.status) {
    if (!rpc) throw Error("--status needs a deployment");
    const report = await remoteStatus(rpc);
    console.log(JSON.stringify(report));
    if (!report.consistent) process.exitCode = 1;
    return;
  }

  const corpus = await loadCorpus();
  let scanned: Scanned[] = [];
  if (values["scan-dir"]) {
    const scan = scanDirectory(resolve(values["scan-dir"]));
    scanned = scan.papers;
    console.error(`[ingest-queue] scanned ${scan.filesRead} files, found ${scanned.length} public identifiers`);
  }
  let resolved: Map<string, Hint> | undefined;
  if (values["resolve-metadata"]) {
    ({ resolved, scanned } = await resolveMetadata(corpus, scanned, httpGet()));
    console.error(`[ingest-queue] resolved metadata for ${resolved.size} papers`);
  }
  // Without a deployment there is no article cache to read; the rows say so rather than guess.
  const cache = rpc ? await inventory(rpc) : undefined;
  const rows = buildRows({ corpus, scanned, cache, resolved });
  const summary = summarize(rows, Date.now(), commitSha());
  if (!rpc) {
    console.log(JSON.stringify({ dryRun: true, ...summary, top: rows.slice(0, 5).map(r => ({ key: r.key, priority: r.priority, bucket: r.sourceBucket })) }));
    return;
  }
  const result = await upload(rpc, rows, summary);
  console.log(JSON.stringify({ ...result, ...(await recountSummary(rpc, Date.now(), commitSha())) }));
}

if (import.meta.main)
  main().catch(() => {
    // RPC errors can contain response bodies, configuration or signed URLs, and a scan error can contain a path.
    console.error("[ingest-queue] Check CLI arguments, configuration, mirror access and deployment.");
    process.exitCode = 1;
  });
