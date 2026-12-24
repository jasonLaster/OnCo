import { createHash } from "node:crypto";
import { JSDOM } from "jsdom";
import { parsePubMedNotices, type PubMedNotice } from "./pubmed";
import { z } from "zod";
import { trialAcronyms } from "@/lib/roadmap-watch";
import { measureToOutcome } from "../fetch-registry-outcomes";
import type { Net } from "./lib";
import { CTGOV_API, type RegistryStudy } from "./trials";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export function digest(value: unknown) {
  return sha256(JSON.stringify(value, (_, v) => v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v));
}

async function json(net: Net, url: string) {
  const r = await net.get(url, { accept: "application/json" });
  if (!r.ok || !r.text) throw new Error(r.blocked ?? r.error ?? "HTTP " + r.status);
  return JSON.parse(r.text) as unknown;
}

const pmid = z.string().regex(/^[1-9]\d*$/);
const text = z.string().min(1);
const moduleObject = z.record(z.string(), z.unknown());
const study = z.object({
  hasResults: z.boolean(),
  protocolSection: z.object({
    identificationModule: z.object({ nctId: text, acronym: text.optional() }),
    statusModule: z.object({ overallStatus: text, lastUpdatePostDateStruct: z.object({ date: text }) }),
    conditionsModule: z.object({ conditions: z.array(text) }).optional(),
    designModule: moduleObject, armsInterventionsModule: moduleObject.optional(),
    outcomesModule: moduleObject.optional(), eligibilityModule: moduleObject.optional(),
    referencesModule: z.object({ references: z.array(z.object({ pmid: pmid.optional(), type: text.optional() })).optional() }).optional(),
  }),
  resultsSection: moduleObject.optional(),
});

export async function readStudy(net: Net, summary: RegistryStudy) {
  const fields = "IdentificationModule,StatusModule,DesignModule,ArmsInterventionsModule,OutcomesModule,EligibilityModule,ReferencesModule,ConditionsModule,ResultsSection,HasResults";
  const body = study.parse(await json(net, CTGOV_API + "/" + summary.nct + "?fields=" + fields));
  const p = body.protocolSection;
  if (p.identificationModule.nctId !== summary.nct || p.statusModule.overallStatus !== summary.overallStatus ||
      p.statusModule.lastUpdatePostDateStruct.date !== summary.lastUpdate || summary.hasResults !== body.hasResults ||
      (body.hasResults && !Object.keys(body.resultsSection ?? {}).length))
    throw new Error("Incomplete or inconsistent study detail");
  // Keep every measure for editorial inspection, including why a row could not be parsed.
  // Numeric results remain in the source capture and are never promoted into content.
  const measures = z.object({ outcomeMeasures: z.array(z.looseObject({ title: text, type: text.optional() })) })
    .optional().parse(body.resultsSection?.outcomeMeasuresModule)?.outcomeMeasures ?? [];
  const outcomes = measures.map(m => {
    const { reason } = measureToOutcome(m, summary.nct, summary.resultsFirstPosted, m.type === "PRIMARY");
    return { title: m.title, type: m.type, reason, sha256: digest(m) };
  });
  const therapies = z.array(z.object({ type: text, name: text })).optional()
    .parse(p.armsInterventionsModule?.interventions)?.filter(i => ["DRUG", "BIOLOGICAL"].includes(i.type)).map(i => i.name) ?? [];
  const references = (p.referencesModule?.references ?? []).flatMap(r => r.pmid ? [{ pmid: r.pmid, type: r.type }] : []);
  return {
    summary, outcomes, therapies, design: digest([p.designModule, p.armsInterventionsModule, p.eligibilityModule, p.conditionsModule]),
    endpoints: digest(p.outcomesModule ?? null), results: body.hasResults ? digest(body.resultsSection) : null,
    references: references.sort((a, b) => (a.pmid + a.type).localeCompare(b.pmid + b.type)),
    acronym: p.identificationModule.acronym, condition: p.conditionsModule?.conditions[0],
  };
}
export type Study = Awaited<ReturnType<typeof readStudy>>;
export type Paper = { pmid: string; doi?: string; title?: string; abstractHash?: string; match: "mention" | "acronym" | "index" };

// Reconcile all years. Delayed indexing and corrected reports can predate the last successful poll.
const epmc = z.object({
  hitCount: z.number().int().nonnegative(), nextCursorMark: text.optional(),
  resultList: z.object({ result: z.array(z.object({
    pmid, doi: z.string().optional(), title: text, abstractText: z.string().optional(),
  })) }),
});
export async function europePmc(net: Net, nct: string, study?: Study, name?: string): Promise<Paper[]> {
  const acronym = name ?? (study?.acronym && trialAcronyms({ name: study.acronym, aka: [] })[0]);
  const terms = ['TITLE_ABS:' + nct];
  const safeTerm = (s: string) => /^[\p{L}\p{N} ()+,./-]{2,100}$/u.test(s);
  // Common words like STORM match unrelated papers in the same disease. Require an arm anchor too.
  const anchors = study?.therapies.filter(safeTerm).slice(0, 4).map(s => 'TITLE_ABS:"' + s + '"') ?? [];
  if (acronym && study?.condition && safeTerm(acronym) && safeTerm(study.condition) && anchors.length)
    terms.push('(TITLE:"' + acronym + '" AND TITLE_ABS:"' + study.condition + '" AND (' + anchors.join(" OR ") + '))');
  const query = "(" + terms.join(" OR ") + ") AND SRC:MED";
  const rows = new Map<string, Paper>();
  const seen = new Set<string>();
  const processed = new Set<string>();
  let cursor = "*", expected: number | undefined;
  for (;;) {
    if (seen.has(cursor)) throw new Error("Repeated Europe PMC cursor");
    seen.add(cursor);
    const params = new URLSearchParams({ query, format: "json", resultType: "core", pageSize: "100", cursorMark: cursor });
    const page = epmc.parse(await json(net, "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + params));
    expected ??= page.hitCount;
    if (expected !== page.hitCount) throw new Error("Europe PMC count changed during pagination");
    for (const r of page.resultList.result) {
      processed.add(r.pmid);
      const exact = new RegExp("\\b" + nct + "\\b", "i").test(r.title + " " + (r.abstractText ?? ""));
      // Europe PMC can match vernacular/non-English titles or indexed fields absent from the English title/abstract.
      // Skip unverified hits rather than failing the entire trial poll.
      if (!exact && (terms.length === 1 || !acronym || !r.title.toLowerCase().includes(acronym.toLowerCase())))
        continue;
      const normalizedDoi = r.doi?.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase() || undefined;
      rows.set(r.pmid, { pmid: r.pmid, doi: normalizedDoi, title: r.title,
        abstractHash: r.abstractText ? sha256(r.abstractText) : undefined, match: exact ? "mention" : "acronym" });
    }
    if (processed.size === expected) return [...rows.values()];
    if (!page.nextCursorMark || !page.resultList.result.length || processed.size > expected) throw new Error("Incomplete Europe PMC page");
    cursor = page.nextCursorMark;
  }
}

const search = z.object({ esearchresult: z.object({
  count: z.string().regex(/^\d+$/), idlist: z.array(pmid), retstart: z.string().regex(/^\d+$/),
  errorlist: z.object({ fieldsnotfound: z.array(text).max(0).optional() }).optional(),
}) });
export async function pubmedSearch(net: Net, nct: string): Promise<Paper[]> {
  const ids = new Set<string>();
  let expected: number | undefined;
  for (;;) {
    const params = new URLSearchParams({ db: "pubmed", term: nct + "[SI] OR " + nct + "[tiab]",
      retmode: "json", retmax: "500", retstart: String(ids.size), tool: "onco_recheck" });
    const { esearchresult: page } = search.parse(await json(net, "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?" + params));
    expected ??= Number(page.count);
    const start = ids.size;
    if (Number(page.retstart) !== start || expected !== Number(page.count) || expected > 9999)
      throw new Error("PubMed pagination incomplete");
    for (const id of page.idlist) ids.add(id);
    if (ids.size === expected) return [...ids].map(pmid => ({ pmid, match: "index" }));
    if (ids.size <= start || ids.size > expected) throw new Error("Incomplete PubMed page");
  }
}

// ELink also fetches large unrelated neighbor sets. The citation itself carries directional
// CommentsCorrections and publication types. Feed those into the same allowlist as weekly recheck.
export async function articleNotices(net: Net, batch: string[]) {
  const params = new URLSearchParams({ db: "pubmed", retmode: "xml", tool: "onco_recheck", id: batch.join(",") });
  const r = await net.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?" + params, { accept: "application/xml" });
  if (!r.ok || !r.text) throw new Error(r.blocked ?? r.error ?? "PubMed HTTP " + r.status);
  const dom = new JSDOM(r.text, { contentType: "text/xml" });
  const found = new Map<string, PubMedNotice[]>();
  try {
    for (const item of dom.window.document.querySelectorAll("PubmedArticle > MedlineCitation")) {
      const id = item.querySelector(":scope > PMID")?.textContent;
      if (!id || !batch.includes(id) || found.has(id) || !item.querySelector("Article > ArticleTitle"))
        throw new Error("Unexpected PubMed citation");
      const pubtype = [...item.querySelectorAll("Article > PublicationTypeList > PublicationType")].map(x => x.textContent ?? "");
      const references = [...item.querySelectorAll("CommentsCorrectionsList > CommentsCorrections")].map(x => ({
        reftype: text.parse(x.getAttribute("RefType")), pmid: x.querySelector("PMID")?.textContent ?? undefined,
      }));
      found.set(id, parsePubMedNotices({ result: { [id]: { pubtype, references } } }));
    }
    // NCBI Bookshelf records (e.g. IQWiG assessments, drug labels) are returned as PubmedBookArticle > BookDocument.
    for (const item of dom.window.document.querySelectorAll("PubmedBookArticle > BookDocument")) {
      const id = item.querySelector(":scope > PMID")?.textContent;
      const hasTitle = !!(item.querySelector("ArticleTitle") || item.querySelector("Book > BookTitle"));
      if (!id || !batch.includes(id) || found.has(id) || !hasTitle)
        throw new Error("Unexpected PubMed book citation");
      const pubtype = [...item.querySelectorAll("PublicationType")].map(x => x.textContent ?? "");
      found.set(id, parsePubMedNotices({ result: { [id]: { pubtype, references: [] } } }));
    }
  } finally { dom.window.close(); }
  // Confirm any PMIDs omitted from a non-empty efetch response: PubMed omits deleted/de-indexed PMIDs
  // (e.g. conference abstracts still indexed by Europe PMC) and reports "cannot get document summary" in esummary.
  const missing = batch.filter(id => !found.has(id));
  if (found.size > 0 && missing.length > 0) {
    try {
      const sumParams = new URLSearchParams({ db: "pubmed", retmode: "json", tool: "onco_recheck", id: missing.join(",") });
      const sumBody = await json(net, "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?" + sumParams) as {
        result?: Record<string, { error?: string }>;
      };
      for (const id of missing) {
        if (sumBody.result?.[id]?.error === "cannot get document summary") found.set(id, []);
      }
    } catch { /* leave missing PMIDs stale if confirmation fails */ }
  }
  return found;
}
