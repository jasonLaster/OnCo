import { parseArgs } from "node:util";
import { buildArticle, capArticle, parseAbstract, parsePubmed } from "../convex/lib/jats.js";
import { backfillPaper, inventory } from "./article-backfill";
import { downloader, pmcHint, type Download, type Fetch, type Paper } from "./article-sources";
import { createRpcClient, loadConfig, mapPool, type RpcClient } from "./client";

const PMID_RE = /^\d{1,10}$/;
const PMCID_RE = /^PMC\d{1,10}$/i;
const DOI_RE = /^10\.\d{4,9}\/\S{1,200}$/;
const EUROPE_PMC = "https://www.ebi.ac.uk/europepmc/webservices/rest";
const NCBI_EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const CROSSREF = "https://api.crossref.org/works";
const decoder = new TextDecoder();

export type ArticleStatus = {
  key: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  sourceKind?: "pmc-fulltext" | "abstract-only" | "metadata-only";
  pdfStatus?: "stored" | "unavailable" | "non-oa" | "error";
  pdfStorageId?: string;
  xmlStorageId?: string;
  fetchedAt?: number;
};

export type GraphPaperLike = {
  id: string;
  kind: string;
  name?: string;
  aka?: ReadonlyArray<string>;
  pmid?: string;
  doi?: string;
  year?: number;
  journal?: string;
  authors?: string;
  paperType?: string;
  pubmedIndex?: { pmid?: string; doi?: string; pmcid?: string };
  reading?: { pmcid?: string; url?: string };
  sources?: ReadonlyArray<{ url?: string }>;
  links?: ReadonlyArray<{ label?: string; url?: string }>;
};

export type NoPmidPaperEntity = {
  entityId: string;
  doi?: string;
  rawDoi?: string;
  title: string;
  aka?: string[];
  authors?: string;
  journal?: string;
  year?: number;
  paperType?: string;
  pmcidHint?: string;
  links?: ReadonlyArray<{ label?: string; url?: string }>;
};

export type EuropePmcRecord = {
  pmid?: string;
  pmcid?: string;
  doi?: string;
  source?: string;
  title?: string;
  authorString?: string;
  pubYear?: string;
  journalInfo?: { journal?: { title?: string } };
  pubTypeList?: { pubType?: string[] };
  isOpenAccess?: string;
  abstractText?: string;
};

export type CrossrefWork = {
  DOI?: string;
  title?: string[];
  author?: Array<{ family?: string; given?: string; name?: string }>;
  "container-title"?: string[];
  published?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "published-online"?: { "date-parts"?: number[][] };
  issued?: { "date-parts"?: number[][] };
  type?: string;
  abstract?: string;
};

export type Resolution =
  | {
      kind: "resolved-pmid";
      entityId: string;
      pmid: string;
      pmcid?: string;
      doi?: string;
      matchSource:
        | "europepmc-doi"
        | "pubmed-esearch-doi"
        | "entity-pubmed-link-verified"
        | "europepmc-title-author-year";
      title?: string;
      year?: string;
      journal?: string;
    }
  | {
      kind: "doi-only";
      entityId: string;
      doi: string;
      pmcid?: string;
      source: "crossref" | "europepmc" | "europepmc+crossref";
      article: ReturnType<typeof buildArticle>;
    }
  | {
      kind: "unresolvable";
      entityId: string;
      doi?: string;
      reason: string;
    };

export type InventoryIndex = {
  byKey: Map<string, ArticleStatus>;
  byDoi: Map<string, ArticleStatus>;
};

export type PaperOutcome =
  | {
      entityId: string;
      doi?: string;
      action: "already-cached-pmid";
      pmid: string;
      cachedKey: string;
      cachedHasDoi: boolean;
      matchSource: Extract<Resolution, { kind: "resolved-pmid" }>["matchSource"];
    }
  | {
      entityId: string;
      doi?: string;
      action: "backfilled-pmid" | "would-backfill-pmid";
      pmid: string;
      pmcid?: string;
      sourceKind?: string;
      pdfStatus?: string;
      xmlError?: boolean;
      matchSource: Extract<Resolution, { kind: "resolved-pmid" }>["matchSource"];
    }
  | {
      entityId: string;
      doi: string;
      action: "already-cached-doi";
      cachedKey: string;
      sourceKind?: string;
    }
  | {
      entityId: string;
      doi: string;
      action: "cached-doi" | "would-cache-doi";
      key: string;
      sourceKind: "abstract-only" | "metadata-only" | "pmc-fulltext";
      source: Extract<Resolution, { kind: "doi-only" }>["source"];
      hasAbstract: boolean;
    }
  | {
      entityId: string;
      doi?: string;
      action: "unresolvable";
      reason: string;
    }
  | {
      entityId: string;
      doi?: string;
      action: "error";
      stage: "resolve" | "backfill-pmid" | "upsert-doi";
      error: string;
    };

const SOURCE_RANK: Record<string, number> = {
  "metadata-only": 1,
  "abstract-only": 2,
  "pmc-fulltext": 3,
};

export function normalizeDoi(raw?: string): string | undefined {
  if (typeof raw !== "string") return undefined;
  const clean = raw
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim();
  if (!DOI_RE.test(clean)) return undefined;
  return clean.toLowerCase();
}

export function selectNoPmidPapers(entities: ReadonlyArray<GraphPaperLike>): NoPmidPaperEntity[] {
  const out: NoPmidPaperEntity[] = [];
  for (const entity of entities) {
    if (entity.kind !== "paper") continue;
    const pmid = entity.pmid ?? entity.pubmedIndex?.pmid;
    if (pmid && PMID_RE.test(pmid)) continue;
    const rawDoi = entity.doi ?? entity.pubmedIndex?.doi;
    const doi = normalizeDoi(rawDoi);
    const pmcidCandidate =
      entity.pubmedIndex?.pmcid ||
      entity.reading?.pmcid ||
      pmcHint(entity.reading?.url) ||
      entity.sources?.map(s => pmcHint(s.url)).find(Boolean);
    const pmcidHint = pmcidCandidate && PMCID_RE.test(pmcidCandidate) ? pmcidCandidate.toUpperCase() : undefined;
    out.push({
      entityId: entity.id,
      ...(doi && { doi }),
      ...(rawDoi && { rawDoi }),
      title: entity.name ?? "",
      ...(entity.aka?.length && { aka: [...entity.aka] }),
      ...(entity.authors && { authors: entity.authors }),
      ...(entity.journal && { journal: entity.journal }),
      ...(entity.year !== undefined && { year: entity.year }),
      ...(entity.paperType && { paperType: entity.paperType }),
      ...(pmcidHint && { pmcidHint }),
      ...(entity.links?.length && { links: entity.links }),
    });
  }
  return out;
}

export async function loadNoPmidPapers(): Promise<NoPmidPaperEntity[]> {
  const { graph } = await import("../../../src/lib/graph");
  return selectNoPmidPapers(graph().entities as ReadonlyArray<GraphPaperLike>);
}

export function indexInventory(rows: Map<string, ArticleStatus>): InventoryIndex {
  const byKey = new Map<string, ArticleStatus>(rows);
  const byDoi = new Map<string, ArticleStatus>();
  for (const row of rows.values()) {
    const doi = normalizeDoi(row.doi) ?? (row.key.startsWith("doi:") ? normalizeDoi(row.key.slice(4)) : undefined);
    if (doi) {
      const existing = byDoi.get(doi);
      // Prefer a PMID-keyed row over a doi:-keyed row if both ever appear.
      if (!existing || (!existing.pmid && row.pmid)) byDoi.set(doi, row);
    }
  }
  return { byKey, byDoi };
}

export function normalizeCrossrefAbstract(raw?: string): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  return raw
    .replace(/<\/?jats:sec\b[^>]*>/gi, "")
    .replace(/<jats:title\b[^>]*>/gi, "<h4>")
    .replace(/<\/jats:title>/gi, "</h4>")
    .replace(/<jats:p\b[^>]*>/gi, "<p>")
    .replace(/<\/jats:p>/gi, "</p>")
    .replace(/<(\/?)jats:/gi, "<$1");
}

function formatCrossrefAuthors(authors?: CrossrefWork["author"]): string {
  if (!authors?.length) return "";
  return authors
    .map(a => {
      if (a.family) {
        const initials = a.given
          ? a.given
              .split(/[\s-]+/)
              .filter(Boolean)
              .map(part => part[0]?.toUpperCase() ?? "")
              .join("")
          : "";
        return [a.family, initials].filter(Boolean).join(" ");
      }
      return a.name?.trim() ?? "";
    })
    .filter(Boolean)
    .join(", ");
}

function extractCrossrefYear(work?: CrossrefWork): string {
  const parts =
    work?.published?.["date-parts"]?.[0] ??
    work?.["published-print"]?.["date-parts"]?.[0] ??
    work?.["published-online"]?.["date-parts"]?.[0] ??
    work?.issued?.["date-parts"]?.[0];
  const year = parts?.[0];
  return typeof year === "number" && year >= 1800 && year <= 2100 ? String(year) : "";
}

function plainText(raw?: string): string {
  if (!raw) return "";
  return parseAbstract(raw)
    .map(p => p.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildDoiOnlyArticle(
  paper: NoPmidPaperEntity,
  opts: { doi: string; epmc?: EuropePmcRecord; crossref?: CrossrefWork },
): ReturnType<typeof buildArticle> {
  const { doi, epmc, crossref } = opts;
  const pmcid = epmc?.pmcid && PMCID_RE.test(epmc.pmcid) ? epmc.pmcid.toUpperCase() : "";
  const abstract = epmc?.abstractText
    ? parseAbstract(epmc.abstractText)
    : crossref?.abstract
      ? parseAbstract(normalizeCrossrefAbstract(crossref.abstract))
      : [];
  const title =
    plainText(epmc?.title) ||
    plainText(crossref?.title?.[0]) ||
    paper.title.trim();
  const authors =
    epmc?.authorString?.trim() ||
    formatCrossrefAuthors(crossref?.author) ||
    paper.authors?.trim() ||
    "";
  const journal =
    epmc?.journalInfo?.journal?.title?.trim() ||
    crossref?.["container-title"]?.[0]?.trim() ||
    paper.journal?.trim() ||
    "";
  const year =
    epmc?.pubYear?.trim() ||
    extractCrossrefYear(crossref) ||
    (paper.year !== undefined ? String(paper.year) : "");
  const pubType =
    epmc?.pubTypeList?.pubType?.join(", ") ||
    crossref?.type?.trim() ||
    "";
  const isOpenAccess = epmc ? epmc.isOpenAccess === "Y" : false;
  const sourceKind = abstract.length ? "abstract-only" : "metadata-only";
  return capArticle({
    pmid: "",
    pmcid,
    doi,
    title,
    authors,
    journal,
    year,
    pubType,
    isOpenAccess,
    sourceKind,
    externalUrls: {
      ...(pmcid && { pmc: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" }),
      doi: "https://doi.org/" + doi,
    },
    abstract,
    sections: [],
  });
}

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "by",
  "for",
  "from",
  "in",
  "into",
  "is",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

function foldAscii(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function titleTokens(raw: string): Set<string> {
  // Strip editorial "Author 1941:" prefix when comparing against canonical paper titles.
  const stripped = raw.replace(/^[^:]{3,40}\b(?:19|20)\d{2}\s*:\s*/i, "");
  const folded = foldAscii(stripped)
    .replace(/\boestrogen/g, "estrogen")
    .replace(/\btumour/g, "tumor")
    .replace(/\bhaem/g, "hem")
    .replace(/\bleukaem/g, "leukem")
    .replace(/\banaem/g, "anem")
    .replace(/\bpaediatr/g, "pediatr")
    .replace(/\bmetastatic\b/g, "metastatic");
  const tokens = folded.match(/[a-z0-9]+/g) ?? [];
  return new Set(tokens.filter(t => t.length >= 3 && !STOPWORDS.has(t)));
}

function extractSurnames(authors?: string): string[] {
  if (!authors) return [];
  return authors
    .split(",")
    .map(part => part.trim())
    .filter(part => part && !/^et\s+al\.?$/i.test(part))
    .map(part => {
      const words = foldAscii(part).match(/[a-z-]+/g) ?? [];
      return words[0] ?? "";
    })
    .filter(w => w.length >= 2);
}

export function matchesTitleAndAuthors(
  paper: NoPmidPaperEntity,
  candidate: { title?: string; authorString?: string; pubYear?: string },
  opts: { allowReprintYear?: boolean } = {},
): boolean {
  if (!candidate.title || !candidate.authorString) return false;
  const expectedSurnames = extractSurnames(paper.authors).slice(0, 2);
  if (!expectedSurnames.length) return false;
  const candAuthors = foldAscii(candidate.authorString);
  for (const surname of expectedSurnames) {
    const re = new RegExp(`\\b${surname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    if (!re.test(candAuthors)) return false;
  }
  const candYear = Number(candidate.pubYear);
  if (paper.year !== undefined && Number.isFinite(candYear)) {
    if (opts.allowReprintYear) {
      if (candYear < paper.year) return false;
    } else if (candYear !== paper.year) {
      return false;
    }
  }
  const candTokens = titleTokens(candidate.title);
  const paperTitles = [paper.title, ...(paper.aka ?? [])].filter(Boolean);
  for (const raw of paperTitles) {
    const pTokens = titleTokens(raw);
    if (pTokens.size < 4 || candTokens.size < 4) continue;
    let overlap = 0;
    for (const tok of pTokens) if (candTokens.has(tok)) overlap++;
    const denom = Math.min(pTokens.size, candTokens.size);
    if (overlap >= 4 && overlap / denom >= 0.75) return true;
  }
  return false;
}

async function fetchJson<T>(get: Download, url: string): Promise<T | undefined> {
  const bytes = await get(url);
  if (!bytes) return undefined;
  try {
    return JSON.parse(decoder.decode(bytes)) as T;
  } catch {
    return undefined;
  }
}

async function fetchEuropePmcByPmid(get: Download, pmid: string): Promise<EuropePmcRecord | undefined> {
  const data = await fetchJson<{ resultList?: { result?: EuropePmcRecord[] } }>(
    get,
    `${EUROPE_PMC}/search?query=EXT_ID:${pmid}%20AND%20SRC:MED&format=json&resultType=core`,
  );
  return data?.resultList?.result?.find(r => r.pmid === pmid);
}

async function fetchPubmedRecord(get: Download, pmid: string): Promise<EuropePmcRecord | undefined> {
  const epmc = await fetchEuropePmcByPmid(get, pmid);
  if (epmc) return epmc;
  const xml = await get(`${NCBI_EUTILS}/efetch.fcgi?db=pubmed&id=${pmid}&retmode=xml`);
  if (!xml) return undefined;
  const parsed = parsePubmed(decoder.decode(xml), pmid);
  return parsed ? (parsed as EuropePmcRecord) : undefined;
}

export async function resolveNoPmidPaper(paper: NoPmidPaperEntity, get: Download): Promise<Resolution> {
  if (paper.doi) {
    // 1. Europe PMC exact DOI search.
    const epmcData = await fetchJson<{ resultList?: { result?: EuropePmcRecord[] } }>(
      get,
      `${EUROPE_PMC}/search?query=DOI:%22${encodeURIComponent(paper.doi)}%22&format=json&resultType=core`,
    );
    const exactEpmc = (epmcData?.resultList?.result ?? []).filter(r => normalizeDoi(r.doi) === paper.doi);
    const withPmid = exactEpmc.find(r => r.pmid && PMID_RE.test(r.pmid));
    if (withPmid?.pmid) {
      return {
        kind: "resolved-pmid",
        entityId: paper.entityId,
        pmid: withPmid.pmid,
        pmcid: withPmid.pmcid && PMCID_RE.test(withPmid.pmcid) ? withPmid.pmcid.toUpperCase() : undefined,
        doi: paper.doi,
        matchSource: "europepmc-doi",
        title: withPmid.title,
        year: withPmid.pubYear,
        journal: withPmid.journalInfo?.journal?.title,
      };
    }

    // 2. PubMed ESearch fallback by exact DOI, strictly verifying returned record DOI.
    const esearch = await fetchJson<{ esearchresult?: { idlist?: string[] } }>(
      get,
      `${NCBI_EUTILS}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(paper.doi)}[doi]&retmode=json`,
    );
    for (const candidate of (esearch?.esearchresult?.idlist ?? []).slice(0, 3)) {
      if (!PMID_RE.test(candidate)) continue;
      const verified = await fetchPubmedRecord(get, candidate);
      if (verified && verified.pmid === candidate && normalizeDoi(verified.doi) === paper.doi) {
        return {
          kind: "resolved-pmid",
          entityId: paper.entityId,
          pmid: candidate,
          pmcid: verified.pmcid && PMCID_RE.test(verified.pmcid) ? verified.pmcid.toUpperCase() : undefined,
          doi: paper.doi,
          matchSource: "pubmed-esearch-doi",
          title: verified.title,
          year: verified.pubYear,
          journal: verified.journalInfo?.journal?.title,
        };
      }
    }

    // 3. Genuine DOI-only paper: verify via Crossref and/or non-MED Europe PMC record.
    const epmcNoPmid = exactEpmc[0];
    const crossrefResp = await fetchJson<{ message?: CrossrefWork }>(
      get,
      `${CROSSREF}/${encodeURIComponent(paper.doi)}`,
    );
    const crossref =
      crossrefResp?.message && normalizeDoi(crossrefResp.message.DOI) === paper.doi
        ? crossrefResp.message
        : undefined;
    if (epmcNoPmid || crossref) {
      const article = buildDoiOnlyArticle(paper, { doi: paper.doi, epmc: epmcNoPmid, crossref });
      if (!article.title && !article.abstract.length) {
        return {
          kind: "unresolvable",
          entityId: paper.entityId,
          doi: paper.doi,
          reason: "Matched DOI record had empty title and abstract",
        };
      }
      return {
        kind: "doi-only",
        entityId: paper.entityId,
        doi: paper.doi,
        pmcid: article.pmcid || undefined,
        source: epmcNoPmid && crossref ? "europepmc+crossref" : crossref ? "crossref" : "europepmc",
        article,
      };
    }

    return {
      kind: "unresolvable",
      entityId: paper.entityId,
      doi: paper.doi,
      reason: "DOI not found in Europe PMC, PubMed, or Crossref",
    };
  }

  // Case C: No PMID and no DOI.
  // C1: Check explicit PubMed links on the entity, strictly verifying author + title (never commentaries).
  for (const link of paper.links ?? []) {
    if (!link.url) continue;
    if (/\b(?:commentary|editorial|news|review of)\b/i.test(link.label ?? "")) continue;
    const pmid = link.url.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{1,10})\b/i)?.[1];
    if (!pmid || !PMID_RE.test(pmid)) continue;
    const record = await fetchPubmedRecord(get, pmid);
    if (record?.pmid === pmid && matchesTitleAndAuthors(paper, record, { allowReprintYear: true })) {
      return {
        kind: "resolved-pmid",
        entityId: paper.entityId,
        pmid,
        pmcid: record.pmcid && PMCID_RE.test(record.pmcid) ? record.pmcid.toUpperCase() : undefined,
        doi: normalizeDoi(record.doi),
        matchSource: "entity-pubmed-link-verified",
        title: record.title,
        year: record.pubYear,
        journal: record.journalInfo?.journal?.title,
      };
    }
  }

  // C2: Europe PMC strict TITLE + first-author + exact year search.
  const firstSurname = extractSurnames(paper.authors)[0];
  const cleanTitle = paper.title.replace(/^[^:]{3,40}\b(?:19|20)\d{2}\s*:\s*/i, "").replace(/"/g, " ").trim();
  if (firstSurname && cleanTitle && paper.year !== undefined) {
    const query = `TITLE:"${cleanTitle}" AND AUTH:"${firstSurname}" AND PUB_YEAR:${paper.year}`;
    const search = await fetchJson<{ resultList?: { result?: EuropePmcRecord[] } }>(
      get,
      `${EUROPE_PMC}/search?query=${encodeURIComponent(query)}&format=json&resultType=core&pageSize=5`,
    );
    const match = (search?.resultList?.result ?? []).find(
      r => r.pmid && PMID_RE.test(r.pmid) && matchesTitleAndAuthors(paper, r, { allowReprintYear: false }),
    );
    if (match?.pmid) {
      return {
        kind: "resolved-pmid",
        entityId: paper.entityId,
        pmid: match.pmid,
        pmcid: match.pmcid && PMCID_RE.test(match.pmcid) ? match.pmcid.toUpperCase() : undefined,
        doi: normalizeDoi(match.doi),
        matchSource: "europepmc-title-author-year",
        title: match.title,
        year: match.pubYear,
        journal: match.journalInfo?.journal?.title,
      };
    }
  }

  return {
    kind: "unresolvable",
    entityId: paper.entityId,
    reason: "No DOI and no verified exact match in Europe PMC",
  };
}

export async function upsertDoiOnlyArticle(
  doi: string,
  article: ReturnType<typeof buildArticle>,
  rpc: RpcClient,
): Promise<ArticleStatus> {
  const key = article.pmcid || "doi:" + doi;
  return rpc<ArticleStatus>("articleUpsert", {
    key,
    ...(article.pmcid && { pmcid: article.pmcid }),
    doi,
    sourceKind: article.sourceKind,
    payloadJson: JSON.stringify(article),
    pdfStatus: article.isOpenAccess ? "unavailable" : "non-oa",
  });
}

export type Services = { rpc: RpcClient; get: Download; post: Fetch; allowRemote?: boolean };

export async function processNoPmidPaper(
  paper: NoPmidPaperEntity,
  resolution: Resolution,
  index: InventoryIndex,
  services: Services | undefined,
  opts: { dryRun?: boolean } = {},
): Promise<PaperOutcome> {
  if (resolution.kind === "unresolvable") {
    return {
      entityId: paper.entityId,
      ...(paper.doi && { doi: paper.doi }),
      action: "unresolvable",
      reason: resolution.reason,
    };
  }

  if (resolution.kind === "resolved-pmid") {
    const existing = index.byKey.get(resolution.pmid);
    if (existing) {
      // Never overwrite existing cached PMID rows.
      return {
        entityId: paper.entityId,
        ...(resolution.doi && { doi: resolution.doi }),
        action: "already-cached-pmid",
        pmid: resolution.pmid,
        cachedKey: existing.key,
        cachedHasDoi: Boolean(existing.doi),
        matchSource: resolution.matchSource,
      };
    }
    if (opts.dryRun || !services) {
      return {
        entityId: paper.entityId,
        ...(resolution.doi && { doi: resolution.doi }),
        action: "would-backfill-pmid",
        pmid: resolution.pmid,
        ...(resolution.pmcid && { pmcid: resolution.pmcid }),
        matchSource: resolution.matchSource,
      };
    }
    try {
      const targetPaper: Paper = {
        pmid: resolution.pmid,
        ...(resolution.pmcid && { pmcid: resolution.pmcid }),
        ...(resolution.doi && { doi: resolution.doi }),
        ...(paper.title && { title: paper.title }),
        ...(paper.year !== undefined && { year: paper.year }),
        ...(paper.journal && { journal: paper.journal }),
      };
      const { saved, xmlError } = await backfillPaper(targetPaper, undefined, services);
      index.byKey.set(resolution.pmid, saved);
      if (resolution.doi) index.byDoi.set(resolution.doi, saved);
      return {
        entityId: paper.entityId,
        ...(resolution.doi && { doi: resolution.doi }),
        action: "backfilled-pmid",
        pmid: resolution.pmid,
        ...(saved.pmcid && { pmcid: saved.pmcid }),
        sourceKind: saved.sourceKind,
        pdfStatus: saved.pdfStatus,
        ...(xmlError && { xmlError }),
        matchSource: resolution.matchSource,
      };
    } catch (err) {
      return {
        entityId: paper.entityId,
        ...(resolution.doi && { doi: resolution.doi }),
        action: "error",
        stage: "backfill-pmid",
        error: err instanceof Error ? err.message : "Backfill failed",
      };
    }
  }

  // Case B: genuine DOI-only paper.
  const doiKey = resolution.pmcid || "doi:" + resolution.doi;
  const existing = index.byDoi.get(resolution.doi) ?? index.byKey.get(doiKey);
  if (existing) {
    // Never downgrade or overwrite an existing PMID-backed row or equal/higher-quality cached DOI row.
    const existingRank = SOURCE_RANK[existing.sourceKind ?? ""] ?? 0;
    const incomingRank = SOURCE_RANK[resolution.article.sourceKind] ?? 0;
    if (existing.pmid || existingRank >= incomingRank) {
      return {
        entityId: paper.entityId,
        doi: resolution.doi,
        action: "already-cached-doi",
        cachedKey: existing.key,
        sourceKind: existing.sourceKind,
      };
    }
  }
  if (opts.dryRun || !services) {
    return {
      entityId: paper.entityId,
      doi: resolution.doi,
      action: "would-cache-doi",
      key: doiKey,
      sourceKind: resolution.article.sourceKind,
      source: resolution.source,
      hasAbstract: resolution.article.abstract.length > 0,
    };
  }
  try {
    const saved = await upsertDoiOnlyArticle(resolution.doi, resolution.article, services.rpc);
    index.byKey.set(saved.key, saved);
    index.byDoi.set(resolution.doi, saved);
    return {
      entityId: paper.entityId,
      doi: resolution.doi,
      action: "cached-doi",
      key: saved.key,
      sourceKind: resolution.article.sourceKind,
      source: resolution.source,
      hasAbstract: resolution.article.abstract.length > 0,
    };
  } catch (err) {
    return {
      entityId: paper.entityId,
      doi: resolution.doi,
      action: "error",
      stage: "upsert-doi",
      error: err instanceof Error ? err.message : "Upsert failed",
    };
  }
}

export function summarizeInventory(papers: ReadonlyArray<NoPmidPaperEntity>, index: InventoryIndex) {
  let withDoi = 0;
  let withoutDoi = 0;
  let cachedByDoi = 0;
  let cachedViaPmidRow = 0;
  let cachedViaDoiRow = 0;
  for (const paper of papers) {
    if (paper.doi) {
      withDoi++;
      const row = index.byDoi.get(paper.doi) ?? index.byKey.get("doi:" + paper.doi);
      if (row) {
        cachedByDoi++;
        if (row.pmid) cachedViaPmidRow++;
        else cachedViaDoiRow++;
      }
    } else {
      withoutDoi++;
    }
  }
  let totalDoiKeyRows = 0;
  let totalPmidKeyRows = 0;
  for (const row of index.byKey.values()) {
    if (row.key.startsWith("doi:")) totalDoiKeyRows++;
    else if (row.pmid) totalPmidKeyRows++;
  }
  return {
    totalExplorerArticles: index.byKey.size,
    totalPmidKeyRows,
    totalDoiKeyRows,
    noPmidEntities: papers.length,
    withDoi,
    withoutDoi,
    cachedByDoi,
    cachedViaPmidRow,
    cachedViaDoiRow,
    uncachedWithDoi: withDoi - cachedByDoi,
  };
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
      "dry-run": { type: "boolean" },
      status: { type: "boolean" },
      workers: { type: "string", default: "4" },
      limit: { type: "string" },
    },
  });
  const workers = positive(values.workers);
  const limit = values.limit === undefined ? undefined : positive(values.limit);
  const dryRun = Boolean(values["dry-run"]);
  const allowRemote = Boolean(values["allow-remote"]);
  const config = loadConfig(values.config);
  if (!config.local && (!allowRemote || new URL(config.site).protocol !== "https:")) {
    console.error("[doi-backfill] Remote targets require HTTPS and --allow-remote");
    process.exitCode = 1;
    return;
  }

  const rpc = createRpcClient(config.site, config.token, "/mirror", { allowRemote });
  const papers = await loadNoPmidPapers();
  const rows = (await inventory(rpc)) as Map<string, ArticleStatus>;
  const index = indexInventory(rows);
  const beforeTotal = index.byKey.size;

  if (values.status) {
    console.log(JSON.stringify(summarizeInventory(papers, index), null, 2));
    return;
  }

  const work = limit !== undefined ? papers.slice(0, limit) : papers;
  const get = downloader();
  const services: Services = { rpc, get, post: fetch, allowRemote };
  const start = performance.now();
  let done = 0;

  const outcomes = await mapPool(work, workers, async paper => {
    let outcome: PaperOutcome;
    try {
      const resolution = await resolveNoPmidPaper(paper, get);
      outcome = await processNoPmidPaper(paper, resolution, index, services, { dryRun });
    } catch (err) {
      outcome = {
        entityId: paper.entityId,
        ...(paper.doi && { doi: paper.doi }),
        action: "error",
        stage: "resolve",
        error: err instanceof Error ? err.message : "Resolution failed",
      };
    }
    if (++done % 10 === 0 || done === work.length) {
      const elapsed = ((performance.now() - start) / 1000).toFixed(1);
      console.error(`[doi-backfill] ${done}/${work.length} processed (${elapsed}s)`);
    }
    return outcome;
  });

  const counts: Record<string, number> = {};
  for (const o of outcomes) counts[o.action] = (counts[o.action] ?? 0) + 1;

  const resolvedPmidMappings = outcomes
    .filter(
      (o): o is Extract<PaperOutcome, { pmid: string }> =>
        o.action === "backfilled-pmid" || o.action === "would-backfill-pmid" || o.action === "already-cached-pmid",
    )
    .map(o => ({
      entityId: o.entityId,
      pmid: o.pmid,
      doi: o.doi,
      action: o.action,
      matchSource: o.matchSource,
      ...("cachedHasDoi" in o ? { cachedHasDoi: o.cachedHasDoi } : {}),
      ...("sourceKind" in o && o.sourceKind ? { sourceKind: o.sourceKind } : {}),
      ...("pdfStatus" in o && o.pdfStatus ? { pdfStatus: o.pdfStatus } : {}),
    }));

  const doiOnlyEntries = outcomes
    .filter(
      (o): o is Extract<PaperOutcome, { action: "cached-doi" | "would-cache-doi" | "already-cached-doi" }> =>
        o.action === "cached-doi" || o.action === "would-cache-doi" || o.action === "already-cached-doi",
    )
    .map(o => ({
      entityId: o.entityId,
      doi: o.doi,
      action: o.action,
      key: "key" in o ? o.key : o.cachedKey,
      sourceKind: o.sourceKind,
      ...("source" in o ? { source: o.source, hasAbstract: o.hasAbstract } : {}),
    }));

  const unresolvable = outcomes.filter(o => o.action === "unresolvable");
  const errors = outcomes.filter(o => o.action === "error");

  console.log(
    JSON.stringify(
      {
        dryRun,
        audited: work.length,
        totalNoPmidPapers: papers.length,
        explorerArticlesBefore: beforeTotal,
        explorerArticlesAfter: index.byKey.size,
        counts,
        seconds: Number(((performance.now() - start) / 1000).toFixed(1)),
        resolvedPmidMappings,
        doiOnlyEntries,
        unresolvable,
        errors,
      },
      null,
      2,
    ),
  );
  if (errors.length > 0) process.exitCode = 1;
}

if (import.meta.main) {
  main().catch(() => {
    // RPC errors can contain response bodies, configuration, or signed URLs.
    console.error("[doi-backfill] Check CLI arguments, configuration, mirror access, and deployment.");
    process.exitCode = 1;
  });
}
