/**
 * Finds and reads the primary records before the answer is written. The model names what to look for; this file does the
 * looking, so the writer works from abstracts, full text and labels rather than from search-result summaries.
 */
import { passages } from "./pages";
import type { FetchText, SourceReader } from "./sources";

export type Plan = {
  papers: { query: string; find: string }[];
  labels: { drug: string; find: string }[];
  openTrials: string[];
};

const words = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);

/** The model's reply is untrusted: keep only short strings in known places, and never more than the limits. */
export function parsePlan(text: string): Plan {
  let raw: any = {};
  try { raw = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { /* an unreadable plan is an empty one */ }
  return {
    papers: list(raw.papers).map(p => ({ query: words(p?.query, 140), find: words(p?.find, 160) })).filter(p => p.query).slice(0, 6),
    labels: list(raw.labels).map(l => ({ drug: words(l?.drug, 60), find: words(l?.find, 160) })).filter(l => l.drug).slice(0, 3),
    openTrials: list(raw.openTrials).map(q => words(q, 100)).filter(Boolean).slice(0, 2),
  };
}

const json = async (fetchText: FetchText, url: string) => {
  const r = await fetchText(url).catch(() => undefined);
  if (r?.status !== 200) return undefined;
  try { return JSON.parse(r.body); } catch { return undefined; }
};

/** Search words only: a colon or bracket would be read as a search operator. */
const plain = (q: string) => q.replace(/[^\p{L}\p{N}\s.+-]/gu, " ").replace(/\b(?:AND|OR|NOT)\b/g, " ").replace(/\s+/g, " ").trim();

/**
 * PubMed's "best match" finds a named trial; Europe PMC sorted by citations finds the paper everyone means by it.
 * Both require every word, so a query that finds nothing is retried without its last words.
 */
async function findPapers(fetchText: FetchText, query: string): Promise<string[]> {
  let q = plain(query);
  const direct = q.match(/^(?:PMID\s*)?(\d{7,9})$/)?.[1];
  if (direct) return [direct];
  for (let tries = 0; tries < 4 && q; tries++) {
    const [best, cited] = await Promise.all([
      json(fetchText, `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=2&sort=relevance&term=${encodeURIComponent(q)}`),
      json(fetchText, `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`TITLE_ABS:(${q}) AND SRC:MED`)}&sort=${encodeURIComponent("CITED desc")}&format=json&resultType=lite&pageSize=1`),
    ]);
    const hits = [...list(best?.esearchresult?.idlist), ...list(cited?.resultList?.result).map(r => r.pmid)].filter(Boolean).map(String);
    if (hits.length) return [...new Set(hits)];
    q = q.split(" ").slice(0, -1).join(" ");
    if (q.split(" ").length < 2) break;
  }
  return [];
}

async function pool<T, R>(items: T[], n: number, run: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await run(items[i]!); } }));
  return out;
}

export async function gatherEvidence(plan: Plan, read: SourceReader, fetchText: FetchText): Promise<string> {
  const found = await pool(plan.papers, 3, async p => (await findPapers(fetchText, p.query)).map(pmid => ({ pmid, find: `${p.find} ${p.query}` })));
  const papers = [...new Map(found.flat().map(p => [p.pmid, p])).values()].slice(0, 11);
  const paperText = await pool(papers, 3, async ({ pmid, find }) => {
    const r = await read(`PMID:${pmid}`);
    if (r.state !== "found") return "";
    const abstract = r.texts.find(t => t.part === "abstract")?.text ?? "";
    const full = r.texts.find(t => t.part === "full-text")?.text;
    return `PMID ${pmid}${r.retracted ? " (RETRACTED: do not use)" : ""} | ${r.title} | ${r.journal ?? ""} ${r.year ?? ""}\nAbstract: ${abstract.slice(0, 3200)}${full ? `\nFrom the full text: ${passages(full, find, 2800)}` : ""}`;
  });
  const labelText = await pool(plan.labels, 2, async l => {
    const hits = list((await json(fetchText, `https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=${encodeURIComponent(plain(l.drug))}&pagesize=10`))?.data);
    const set = hits.sort((a, b) => String(b.published_date).length - String(a.published_date).length)[0]?.setid;
    if (!set) return "";
    const r = await read(`LABEL:${set}`);
    return r.state === "found" ? `US label: ${r.title} | ${r.url}\n${passages(r.texts.at(-1)!.text, l.find, 3500)}` : "";
  });
  const trialText = await pool(plan.openTrials, 2, async q => list((await json(fetchText, `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(plain(q))}&filter.overallStatus=RECRUITING&pageSize=4&fields=NCTId,BriefTitle,OverallStatus,BriefSummary`))?.studies)
    .map(s => `${s.protocolSection?.identificationModule?.nctId} | recruiting | ${s.protocolSection?.identificationModule?.briefTitle}: ${words(s.protocolSection?.descriptionModule?.briefSummary, 260)}`).join("\n"));
  return [...paperText, ...labelText, ...trialText].filter(Boolean).join("\n\n---\n\n");
}
