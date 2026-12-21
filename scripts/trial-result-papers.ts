/**
 * Result publications of closed cancer trials, ready for the ingest queue.
 *
 * A closed trial carries its results. Some are posted on ClinicalTrials.gov; the rest live in a paper. This script
 * finds the paper, proves it is a real report on that trial, says how to read it (full text or abstract only) and
 * drops what the corpus or the queue already holds.
 *
 *   npx tsx scripts/trial-result-papers.ts registry    closed interventional cancer trials and their RESULT references
 *   npx tsx scripts/trial-result-papers.ts pubmed      PubMed records whose secondary-source field names an NCT id
 *   npx tsx scripts/trial-result-papers.ts resolve     every candidate PMID through Europe PMC
 *   npx tsx scripts/trial-result-papers.ts oa          Europe PMC isOpenAccess, PMCID and the S3 pmc-oa-opendata copy
 *   npx tsx scripts/trial-result-papers.ts queue       every row of the Convex ingest queue (read only)
 *   npx tsx scripts/trial-result-papers.ts build       classify, drop the corpus and the queue, write the candidates file
 *   npx tsx scripts/trial-result-papers.ts all
 *
 * Rules (no invented facts):
 *   - an identifier comes from a registry reference or a PubMed record that names the NCT id; none is recalled;
 *   - every PMID is resolved through Europe PMC and kept only when its publication type and title say it is a primary
 *     or secondary results report: protocols, design papers, reviews, meta-analyses, editorials, letters, errata,
 *     case reports, cost-effectiveness analyses and plain-language summaries are dropped, with the reason counted;
 *   - a paper that names more than three trials is a pooled or umbrella analysis and is dropped;
 *   - the reason each paper was kept is written beside it.
 *
 * Polite by design: one request at a time to NCBI (at most three a second, no key), a short gap for Europe PMC, a
 * generic tool name and no contact address. Every raw answer is cached under the work directory, so a re-run is free.
 * Nothing is written to Convex here. `bun run packages/convex-mirror/src/trial-result-enqueue.ts` upserts the candidates
 * file into the queue's `trial-result` bucket with the mirror token.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const TOOL = "onco-research";
const NCBI_GAP_MS = 400;
const EPMC_GAP_MS = 150;
const CONVEX_QUERY = "https://expert-gazelle-103.convex.cloud/api/query";
const PHASE_RANK = (phases: string[]) =>
  phases.includes("PHASE3") ? 3 : phases.includes("PHASE2") ? 2 : 1;

// ---------------------------------------------------------------------------------------------------------------------
// Pure helpers (these are what the test pins)
// ---------------------------------------------------------------------------------------------------------------------

export type RegistryTrial = {
  nct: string;
  status: string;
  phases: string[];
  start?: string;
  primaryCompletion?: string;
  /** PMIDs of references of type RESULT. */
  resultPmids: string[];
};

/** Last day of a ClinicalTrials.gov date, which is `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. */
export function endOfDate(date: string | undefined): string | undefined {
  if (!date) return undefined;
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(date);
  if (!m) return undefined;
  const year = Number(m[1]);
  const month = m[2] ? Number(m[2]) : 12;
  const day = m[3] ? Number(m[3]) : new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Closed means COMPLETED or TERMINATED, or UNKNOWN with a primary completion date in the past. WITHDRAWN never
 * started, so it has no results; UNKNOWN with no date cannot be called closed.
 */
export function isClosed(trial: Pick<RegistryTrial, "status" | "primaryCompletion">, asOf: string): boolean {
  if (trial.status === "COMPLETED" || trial.status === "TERMINATED") return true;
  if (trial.status !== "UNKNOWN") return false;
  const end = endOfDate(trial.primaryCompletion);
  return !!end && end < asOf;
}

/** One `<PubmedArticle>` reduced to what linking needs. */
export type PubmedLink = { pmid: string; ncts: string[]; pubTypes: string[]; title: string; year?: number };

export function parsePubmedXml(xml: string): PubmedLink[] {
  const out: PubmedLink[] = [];
  for (const block of xml.split("<PubmedArticle>").slice(1)) {
    const article = block.split("</PubmedArticle>")[0]!;
    const pmid = /<PMID[^>]*>(\d+)<\/PMID>/.exec(article)?.[1];
    if (!pmid) continue;
    const ncts = new Set<string>();
    for (const bank of article.matchAll(/<DataBank>([\s\S]*?)<\/DataBank>/g)) {
      if (!/<DataBankName>\s*ClinicalTrials\.gov\s*<\/DataBankName>/i.test(bank[1]!)) continue;
      for (const n of bank[1]!.matchAll(/<AccessionNumber>\s*(NCT\d{8})\s*<\/AccessionNumber>/gi)) ncts.add(n[1]!.toUpperCase());
    }
    const pubTypes = [...article.matchAll(/<PublicationType[^>]*>([^<]*)<\/PublicationType>/g)].map(m => decode(m[1]!));
    const title = decode(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/.exec(article)?.[1] ?? "").replace(/<[^>]+>/g, "");
    const year = /<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/.exec(article)?.[1];
    out.push({ pmid, ncts: [...ncts], pubTypes, title, year: year ? Number(year) : undefined });
  }
  return out;
}

function decode(s: string): string {
  return s
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

/** What Europe PMC says about one PMID. */
export type Resolved = {
  pmid: string;
  pmcid?: string;
  doi?: string;
  title: string;
  journal?: string;
  year?: number;
  pubTypes: string[];
  isOpenAccess: boolean;
  inEPMC: boolean;
};

const CLINICAL_TRIAL_TYPE =
  /^(clinical trial(, phase [ivx]+| phase [ivx]+)?|randomized controlled trial|controlled clinical trial|pragmatic clinical trial|equivalence trial|adaptive clinical trial)$/i;
const EXCLUDED_TYPE =
  /^(review|systematic review|meta-analysis|editorial|comment|letter|published erratum|erratum|retraction of publication|retracted publication|expression of concern|news|newspaper article|guideline|practice guideline|biography|interview|lecture|congress|consensus development conference|introductory journal article|case reports|webcast|patient education handout|clinical trial protocol|clinical trial, veterinary|preprint|portrait|historical article|personal narrative|autobiography|review-article|case-report|letter-to-the-editor|editorial-material|news-item|book-review|obituary|discussion|abstract|systematic-review|editorial|article-commentary|correction|letter|consensus statement|technical report|network meta-analysis|scoping review|conference proceedings|clinical conference|video-audio media|seminal article|report|other)$/i;
const EXCLUDED_TITLE: Array<[string, RegExp]> = [
  ["protocol", /\b(study protocol|trial protocol|protocol for|protocol of|statistical analysis plan|rationale and design|design and rationale|study design|trial design|design of the|methodology of|trial in progress|is ongoing|ongoing (phase|trial|study|randomi))\b/i],
  ["baseline-only", /\bbaseline (characteristics|data)\b/i],
  ["economic", /\b(cost[- ]effective|cost[- ]utility|economic evaluation|budget impact)/i],
  ["plain-language", /\bplain[- ]language summary\b/i],
  ["pooled", /\b(meta-analys[ie]s|pooled analysis|systematic review)\b/i],
  ["erratum", /^(erratum|correction|corrigendum|retraction)\b/i],
  ["commentary", /^(comment on|reply to|response to|re:)\b/i],
];
const RESULT_LANGUAGE =
  /\b(randomi[sz]ed|randomi[sz]ation|phase\s*(?:[1-4]|i{1,3}v?)\b|trial|versus|vs\.?|compared (?:with|to)|interim|final analysis|long-term (?:follow-up|results|outcomes)|follow-up (?:of|from|analysis)|secondary analysis|post[- ]hoc|exploratory analysis|subgroup|patient-reported|quality of life|overall survival|progression-free|efficacy|toxicity|tolerability|safety and)\b/i;
const OBSERVATIONAL_TITLE = /\b(retrospective|cohort study|case series|registry|survey|real-world|real world|database|SEER|nationwide|population-based)\b/i;

export type Verdict = {
  keep: boolean;
  /** high: Europe PMC types it as a clinical trial report. medium: a journal article whose title reads as a result. */
  confidence?: "high" | "medium";
  reason: string;
};

/** Decide, from Europe PMC's own publication type and the title, whether a paper is a results report. */
export function classifyPaper(p: Pick<Resolved, "title" | "pubTypes">): Verdict {
  const bad = p.pubTypes.find(t => EXCLUDED_TYPE.test(t) || /protocol/i.test(t));
  if (bad) return { keep: false, reason: `pubType:${bad}` };
  for (const [name, re] of EXCLUDED_TITLE) if (re.test(p.title)) return { keep: false, reason: `title:${name}` };
  const trialType = p.pubTypes.find(t => CLINICAL_TRIAL_TYPE.test(t));
  if (trialType) return { keep: true, confidence: "high", reason: `pubType:${trialType}` };
  if (RESULT_LANGUAGE.test(p.title) && !OBSERVATIONAL_TITLE.test(p.title))
    return { keep: true, confidence: "medium", reason: "no clinical-trial publication type; title reads as a trial result" };
  return { keep: false, reason: "no-trial-signal" };
}

/** Phase first, then recency. Queue priority is 0 to 100 and runs high first; research-library sits at 80 to 100. */
export function priorityFor(phases: string[], year: number | undefined, asOfYear: number): number {
  const base = PHASE_RANK(phases) === 3 ? 70 : PHASE_RANK(phases) === 2 ? 50 : 30;
  const age = year ? Math.min(Math.max(asOfYear - year, 0), 30) : 30;
  return base + Math.round(((30 - age) / 30) * 19);
}

/**
 * A title-only match found through PubMed alone is the noisiest tier (recruitment studies, plain-language summaries,
 * biomarker papers). It is held back, with its reason, until a person or a better rule clears it.
 */
export function isRecommended(c: { confidence: "high" | "medium"; linkedBy: string[] }): boolean {
  return c.confidence === "high" || c.linkedBy.includes("ctgov-result-reference");
}

/** Full text only when the PMC open-access copy exists on S3 and names the same PMID. */
export function readingRoute(oa: { s3Oa?: boolean; s3PmidMatches?: boolean }): "full-text" | "abstract-only" {
  return oa.s3Oa && oa.s3PmidMatches ? "full-text" : "abstract-only";
}

// ---------------------------------------------------------------------------------------------------------------------
// Network, cached and polite
// ---------------------------------------------------------------------------------------------------------------------

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let lastNcbi = 0;
let lastEpmc = 0;

async function http(url: string, init: RequestInit & { gap?: "ncbi" | "epmc" } = {}, tries = 5): Promise<string | null> {
  for (let attempt = 0; attempt < tries; attempt++) {
    if (init.gap === "ncbi") { const w = lastNcbi + NCBI_GAP_MS - Date.now(); if (w > 0) await sleep(w); lastNcbi = Date.now(); }
    if (init.gap === "epmc") { const w = lastEpmc + EPMC_GAP_MS - Date.now(); if (w > 0) await sleep(w); lastEpmc = Date.now(); }
    try {
      const r = await fetch(url, { ...init, headers: { "User-Agent": `${TOOL}/1.0`, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(90_000) });
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
      if (!r.ok) return null;
      return await r.text();
    } catch { await sleep(1500 * (attempt + 1)); }
  }
  return null;
}

const WORK = process.env.TRIAL_RESULT_WORK ?? join(homedir(), ".onco-modal", "ingestion-manager", "trial-result-cache");
const read = <T>(name: string, fallback: T): T => (existsSync(join(WORK, name)) ? (JSON.parse(readFileSync(join(WORK, name), "utf8")) as T) : fallback);
const write = (name: string, value: unknown) => { mkdirSync(WORK, { recursive: true }); writeFileSync(join(WORK, name), JSON.stringify(value)); };
const asOf = () => new Date().toISOString().slice(0, 10);

// --- registry ---------------------------------------------------------------------------------------------------

type RegistryStudy = {
  protocolSection: {
    identificationModule: { nctId: string };
    statusModule: { overallStatus: string; startDateStruct?: { date?: string }; primaryCompletionDateStruct?: { date?: string } };
    designModule?: { phases?: string[] };
    referencesModule?: { references?: { type?: string; pmid?: string }[] };
  };
};

async function stageRegistry() {
  const out: RegistryTrial[] = [];
  for (const status of ["COMPLETED", "TERMINATED", "UNKNOWN"]) {
    let token: string | undefined;
    do {
      const q = new URLSearchParams({
        "query.cond": "cancer", "filter.advanced": "AREA[StudyType]INTERVENTIONAL", "filter.overallStatus": status,
        fields: "NCTId,OverallStatus,Phase,StartDate,PrimaryCompletionDate,ReferencesModule", pageSize: "1000",
      });
      if (token) q.set("pageToken", token);
      const text = await http(`https://clinicaltrials.gov/api/v2/studies?${q}`);
      if (!text) throw new Error(`ClinicalTrials.gov page failed for ${status}`);
      const body = JSON.parse(text) as { studies?: RegistryStudy[]; nextPageToken?: string };
      for (const s of body.studies ?? []) {
        const p = s.protocolSection;
        out.push({
          nct: p.identificationModule.nctId,
          status: p.statusModule.overallStatus,
          phases: p.designModule?.phases ?? [],
          start: p.statusModule.startDateStruct?.date,
          primaryCompletion: p.statusModule.primaryCompletionDateStruct?.date,
          resultPmids: [...new Set<string>((p.referencesModule?.references ?? []).filter(r => r.type === "RESULT" && r.pmid).map(r => String(r.pmid)))],
        });
      }
      token = body.nextPageToken;
      console.log(`registry ${status}: ${out.length}`);
    } while (token);
  }
  write("registry.json", { asOf: asOf(), trials: out });
}

// --- PubMed secondary-source link -------------------------------------------------------------------------------

const CANCER_TERMS =
  "(neoplasms[mh] OR cancer[tiab] OR carcinoma[tiab] OR tumor[tiab] OR tumour[tiab] OR lymphoma[tiab] OR leukemia[tiab] OR leukaemia[tiab] OR myeloma[tiab] OR sarcoma[tiab] OR melanoma[tiab] OR glioma[tiab] OR glioblastoma[tiab] OR neoplasm*[tiab] OR neoplasia[tiab] OR malignan*[tiab] OR metasta*[tiab] OR oncolog*[tiab] OR Hodgkin[tiab] OR NSCLC[tiab] OR myelodysplastic[tiab] OR chemotherapy[tiab] OR radiotherapy[tiab])";

async function stagePubmed() {
  const links = read<Record<string, PubmedLink>>("pubmed.json", {});
  const thisYear = new Date().getUTCFullYear();
  for (let year = 1997; year <= thisYear; year++) {
    const term = `ClinicalTrials.gov[si] AND ${CANCER_TERMS} AND ("${year}/01/01"[PDAT] : "${year}/12/31"[PDAT])`;
    const search = await http(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmax=10000&retmode=json&tool=${TOOL}&term=${encodeURIComponent(term)}`,
      { gap: "ncbi" },
    );
    if (!search) throw new Error(`esearch failed ${year}`);
    const ids: string[] = JSON.parse(search).esearchresult.idlist;
    const todo = ids.filter(id => !links[id]);
    console.log(`pubmed ${year}: ${ids.length} records, ${todo.length} to fetch`);
    for (let i = 0; i < todo.length; i += 200) {
      const batch = todo.slice(i, i + 200);
      const xml = await http("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi", {
        method: "POST", gap: "ncbi",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ db: "pubmed", retmode: "xml", tool: TOOL, id: batch.join(",") }).toString(),
      });
      if (!xml) throw new Error(`efetch failed ${year} +${i}`);
      for (const l of parsePubmedXml(xml)) links[l.pmid] = l;
    }
    write("pubmed.json", links);
  }
}

// --- Europe PMC -------------------------------------------------------------------------------------------------

type EuropePmcResult = {
  pmid?: string; pmcid?: string; doi?: string; title?: string; pubYear?: string;
  journalInfo?: { journal?: { title?: string } };
  pubTypeList?: { pubType?: string[] };
  isOpenAccess?: string; inEPMC?: string;
};

async function stageResolve() {
  const reg = read<{ trials: RegistryTrial[] }>("registry.json", { trials: [] });
  const closed = new Set(reg.trials.filter(t => isClosed(t, asOf())).map(t => t.nct));
  const links = read<Record<string, PubmedLink>>("pubmed.json", {});
  const wanted = new Set<string>();
  for (const t of reg.trials) if (closed.has(t.nct)) t.resultPmids.forEach(p => wanted.add(p));
  for (const l of Object.values(links)) if (l.ncts.some(n => closed.has(n))) wanted.add(l.pmid);
  const done = read<Record<string, Resolved | null>>("epmc.json", {});
  const todo = [...wanted].filter(p => !(p in done));
  console.log(`resolve: ${wanted.size} candidate PMIDs, ${todo.length} to resolve`);
  for (let i = 0; i < todo.length; i += 25) {
    const batch = todo.slice(i, i + 25);
    const query = `(${batch.map(p => `EXT_ID:${p}`).join(" OR ")}) AND SRC:MED`;
    const text = await http(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?${new URLSearchParams({ query, format: "json", resultType: "core", pageSize: "100" })}`, { gap: "epmc" });
    if (!text) throw new Error(`Europe PMC failed at batch ${i}`);
    const found = new Map<string, Resolved>();
    for (const r of (JSON.parse(text).resultList?.result ?? []) as EuropePmcResult[]) {
      if (!r.pmid) continue;
      found.set(String(r.pmid), {
        pmid: String(r.pmid), pmcid: r.pmcid, doi: r.doi, title: decode(String(r.title ?? "")).replace(/<[^>]+>/g, ""),
        journal: r.journalInfo?.journal?.title, year: r.pubYear ? Number(r.pubYear) : undefined,
        pubTypes: r.pubTypeList?.pubType ?? [], isOpenAccess: r.isOpenAccess === "Y", inEPMC: r.inEPMC === "Y",
      });
    }
    for (const p of batch) done[p] = found.get(p) ?? null;
    if ((i / 25) % 20 === 0) { write("epmc.json", done); console.log(`resolve ${i + batch.length}/${todo.length}`); }
  }
  write("epmc.json", done);
}

// --- OA: Europe PMC flag plus the S3 open-data copy --------------------------------------------------------------

type S3Entry = { oa?: boolean; pmid?: string; license?: string; manuscript?: boolean; version?: number | null };

async function s3Entry(pmcid: string): Promise<S3Entry> {
  for (const v of [1, 2, 3]) {
    const text = await http(`https://pmc-oa-opendata.s3.amazonaws.com/${pmcid}.${v}/${pmcid}.${v}.json`, {}, 1);
    if (!text) continue;
    const d = JSON.parse(text);
    return { oa: !!d.is_pmc_openaccess, pmid: d.pmid ? String(d.pmid) : undefined, license: d.license_code, manuscript: d.is_manuscript, version: v };
  }
  return { version: null };
}

async function stageOa() {
  const epmc = read<Record<string, Resolved | null>>("epmc.json", {});
  const s3 = read<Record<string, S3Entry>>("s3.json", {});
  const todo = [...new Set(Object.values(epmc).filter((r): r is Resolved => !!r && classifyPaper(r).keep && !!r.pmcid).map(r => r.pmcid!))].filter(p => !(p in s3));
  console.log(`oa: ${todo.length} PMCIDs to check on S3`);
  let next = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (next < todo.length) {
      const id = todo[next++]!;
      s3[id] = await s3Entry(id);
      if (next % 500 === 0) { write("s3.json", s3); console.log(`oa ${next}/${todo.length}`); }
    }
  }));
  write("s3.json", s3);
}

// --- the Convex queue, read only --------------------------------------------------------------------------------

async function stageQueue() {
  const keys: Record<string, { status: string; bucket: string }> = {};
  for (const status of ["pending", "queued", "in_progress", "extracted", "verified", "skipped"]) {
    let cursor: string | null = null;
    for (;;) {
      const text = await http(CONVEX_QUERY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "ingestQueue:list", args: { status, limit: 100, ...(cursor ? { cursor } : {}) }, format: "json" }) });
      if (!text) throw new Error(`queue read failed (${status})`);
      const v = JSON.parse(text).value;
      const page: { key: string; status: string; sourceBucket: string }[] = v.page ?? v.items ?? [];
      for (const row of page) keys[row.key] = { status: row.status, bucket: row.sourceBucket };
      cursor = v.continueCursor ?? v.nextCursor ?? null;
      if (!page.length || !cursor || v.isDone) break;
    }
    console.log(`queue ${status}: ${Object.keys(keys).length} rows so far`);
  }
  write("queue.json", keys);
}

/**
 * PMIDs that already carry extracted results. Same rule as `corpusFiles` in scripts/reasoning/fulltext-digest.ts (a
 * `"<pmid>":` key in a paper-results file), read in one pass instead of one scan per PMID.
 */
export function corpusPmids(wanted: Set<string>, dir?: string): Set<string> {
  const found = new Set<string>();
  const target = dir ?? join(process.cwd(), "src", "data");
  const files = existsSync(target)
    ? readdirSync(target).filter(f => /^paper-results.*\.json$|-paper-results.*\.json$/.test(f))
    : [];
  if (files.length || dir !== undefined) {
    for (const file of files) {
      for (const m of readFileSync(join(target, file), "utf8").matchAll(/"(\d{1,9})":/g)) if (wanted.has(m[1]!)) found.add(m[1]!);
    }
    return found;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { convexEdition } = require("../src/lib/convex-edition") as typeof import("../src/lib/convex-edition");
  for (const pmid of Object.keys(convexEdition()?.paperResults ?? {})) {
    if (wanted.has(pmid)) found.add(pmid);
  }
  return found;
}

// --- build ------------------------------------------------------------------------------------------------------

export type Candidate = {
  key: string; pmid: string; pmcid?: string; doi?: string; title: string; journal?: string; year?: number;
  pubTypes: string[]; ncts: string[]; trials: { nct: string; status: string; phases: string[]; start?: string }[];
  linkedBy: string[]; keepReason: string; confidence: "high" | "medium";
  oa: { epmcIsOpenAccess: boolean; pmcid?: string; s3?: { oa?: boolean; pmidMatches: boolean; license?: string; manuscript?: boolean }; route: "full-text" | "abstract-only" };
  priority: number; phase: string;
};

async function stageBuild() {
  const reg = read<{ asOf: string; trials: RegistryTrial[] }>("registry.json", { asOf: asOf(), trials: [] });
  const links = read<Record<string, PubmedLink>>("pubmed.json", {});
  const epmc = read<Record<string, Resolved | null>>("epmc.json", {});
  const s3 = read<Record<string, S3Entry>>("s3.json", {});
  const queue = read<Record<string, unknown>>("queue.json", {});
  const today = asOf();
  const trialBy = new Map(reg.trials.map(t => [t.nct, t]));
  const closed = reg.trials.filter(t => isClosed(t, today));
  const closedSet = new Set(closed.map(t => t.nct));

  // paper -> closed trials, and how it was found
  const byPmid = new Map<string, { ncts: Set<string>; via: Set<string>; allNcts: Set<string> }>();
  const touch = (pmid: string) => byPmid.get(pmid) ?? (byPmid.set(pmid, { ncts: new Set(), via: new Set(), allNcts: new Set() }), byPmid.get(pmid)!);
  for (const t of closed) for (const p of t.resultPmids) { const e = touch(p); e.ncts.add(t.nct); e.via.add("ctgov-result-reference"); e.allNcts.add(t.nct); }
  for (const l of Object.values(links)) {
    const mine = l.ncts.filter(n => closedSet.has(n));
    if (!mine.length) continue;
    const e = touch(l.pmid);
    mine.forEach(n => e.ncts.add(n));
    e.via.add("pubmed-secondary-source");
    l.ncts.forEach(n => e.allNcts.add(n));
  }
  // a registry reference shared by many trials is a pooled paper too
  const refCount = new Map<string, number>();
  for (const t of reg.trials) for (const p of t.resultPmids) refCount.set(p, (refCount.get(p) ?? 0) + 1);

  const dropped: Record<string, number> = {};
  const drop = (why: string) => { dropped[why] = (dropped[why] ?? 0) + 1; };
  const kept: Candidate[] = [];
  let unresolved = 0;
  for (const [pmid, e] of byPmid) {
    const r = epmc[pmid];
    if (!r) { unresolved++; continue; }
    const verdict = classifyPaper(r);
    if (!verdict.keep) { drop(verdict.reason.startsWith("pubType") ? verdict.reason : verdict.reason); continue; }
    const many = Math.max(e.allNcts.size, refCount.get(pmid) ?? 0);
    if (many > 3) { drop("multi-trial"); continue; }
    const trials = [...e.ncts].map(n => trialBy.get(n)!).filter(Boolean);
    const firstStart = Math.min(...trials.map(t => Number(t.start?.slice(0, 4) ?? 9999)));
    if (r.year && firstStart !== 9999 && r.year < firstStart - 1) { drop("predates-trial"); continue; }
    const phases = [...new Set(trials.flatMap(t => t.phases))];
    const s3e = r.pmcid ? s3[r.pmcid] : undefined;
    const s3PmidMatches = !!s3e?.pmid && s3e.pmid === pmid;
    const route = readingRoute({ s3Oa: s3e?.oa, s3PmidMatches });
    kept.push({
      key: `pmid:${pmid}`, pmid, pmcid: r.pmcid, doi: r.doi, title: r.title, journal: r.journal, year: r.year, pubTypes: r.pubTypes,
      ncts: [...e.ncts].sort(),
      trials: trials.map(t => ({ nct: t.nct, status: t.status, phases: t.phases, start: t.start })),
      linkedBy: [...e.via].sort(), keepReason: verdict.reason, confidence: verdict.confidence!,
      oa: { epmcIsOpenAccess: r.isOpenAccess, pmcid: r.pmcid, s3: s3e ? { oa: s3e.oa, pmidMatches: s3PmidMatches, license: s3e.license, manuscript: s3e.manuscript } : undefined, route },
      priority: priorityFor(phases, r.year, Number(today.slice(0, 4))),
      phase: PHASE_RANK(phases) === 3 ? "3" : PHASE_RANK(phases) === 2 ? "2" : "other",
    });
  }

  // corpus and queue
  const inCorpus = corpusPmids(new Set(kept.map(c => c.pmid)));
  const fresh: Candidate[] = [];
  let alreadyInCorpus = 0, alreadyQueued = 0;
  for (const c of kept) {
    if (inCorpus.has(c.pmid)) { alreadyInCorpus++; continue; }
    if (c.key in queue) { alreadyQueued++; continue; }
    fresh.push(c);
  }
  const held = fresh.filter(c => !isRecommended(c));
  fresh.splice(0, fresh.length, ...fresh.filter(isRecommended));
  fresh.sort((a, b) => b.priority - a.priority || (b.year ?? 0) - (a.year ?? 0) || a.pmid.localeCompare(b.pmid));

  const byPhaseTrials = (rank: number) => closed.filter(t => PHASE_RANK(t.phases) === rank);
  const withPaper = new Set(kept.flatMap(c => c.ncts));
  const scan = (rank: number) => ({ scanned: byPhaseTrials(rank).length, withResultPaper: byPhaseTrials(rank).filter(t => withPaper.has(t.nct)).length });
  const count = (list: Candidate[]) => ({ papers: list.length, fullText: list.filter(c => c.oa.route === "full-text").length, abstractOnly: list.filter(c => c.oa.route === "abstract-only").length });
  const summary = {
    generatedAt: new Date().toISOString(), asOf: today, bucket: "trial-result",
    closedTrials: { scanned: closed.length, withAtLeastOneResultPaper: withPaper.size, phase3: scan(3), phase2: scan(2), other: scan(1) },
    candidatePmids: byPmid.size, unresolvedInEuropePmc: unresolved, dropped,
    keptBeforeDedupe: count(kept), alreadyInCorpus, alreadyInQueue: alreadyQueued, newCandidates: count(fresh),
    newByConfidence: { high: fresh.filter(c => c.confidence === "high").length, medium: fresh.filter(c => c.confidence === "medium").length },
    newByPhase: { "3": fresh.filter(c => c.phase === "3").length, "2": fresh.filter(c => c.phase === "2").length, other: fresh.filter(c => c.phase === "other").length },
    held: { papers: held.length, reason: "medium confidence and linked through PubMed only; listed under `held`, not enqueued" },
    enqueued: 0,
    enqueue: "bun run packages/convex-mirror/src/trial-result-enqueue.ts --allow-remote (needs the mirror token)",
  };
  const outPath = process.env.TRIAL_RESULT_OUT ?? join(homedir(), ".onco-modal", "ingestion-manager", "trial-result-candidates.json");
  mkdirSync(join(outPath, ".."), { recursive: true });
  writeFileSync(outPath, JSON.stringify({ summary, candidates: fresh, held }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
}

async function main() {
  const stage = process.argv[2];
  const stages: Record<string, () => Promise<void>> = { registry: stageRegistry, pubmed: stagePubmed, resolve: stageResolve, oa: stageOa, queue: stageQueue, build: stageBuild };
  if (stage === "all") { for (const s of ["registry", "pubmed", "resolve", "oa", "queue", "build"]) await stages[s]!(); return; }
  if (!stage || !stages[stage]) { console.error("usage: trial-result-papers.ts registry|pubmed|resolve|oa|queue|build|all"); process.exit(2); }
  await stages[stage]!();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
}
