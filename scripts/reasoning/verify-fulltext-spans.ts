/**
 * npx tsx scripts/reasoning/verify-fulltext-spans.ts [--limit 25] [--json]
 * Read-only audit. One check per non-abstract result, even for shared spans.
 * Matches establish contiguous wording, not the table coordinates or clinical
 * interpretation. A linked supplement may be absent from an available article.
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";

type Span = { id: string; source: { section: string; text: string; url?: string; location?: string } };
type DocumentId = { pmid: string; pmcid: string };
type Status = "matched" | "mismatch" | "xml-unavailable";
type RequestXml = (url: string, init: RequestInit) => Promise<Response>;
const whitespace = (s: string) => s.replace(/\s+/gu, " ").trim();

/** Parse as XML to decode entities, preserve inline text and reject HTML error pages.
 * Whitespace separates cells and paragraphs, but never splits a word around inline markup. */
export function normalizeFullTextXml(xml: string, expected?: DocumentId): string {
  const dom = new JSDOM(xml, { contentType: "text/xml" });
  try {
    const doc = dom.window.document;
    const article = doc.querySelector("article");
    if (!article || !article.querySelector(":scope > body")) throw new Error("no article body");
    if (expected) {
      const ids = article.querySelectorAll(":scope > front > article-meta > article-id");
      const pmid = [...ids].find(id => id.getAttribute("pub-id-type") === "pmid")?.textContent?.trim();
      const pmc = [...ids].find(id => ["pmc", "pmcid"].includes(id.getAttribute("pub-id-type") ?? ""))?.textContent?.trim();
      if (pmid !== expected.pmid || (pmc && pmc.replace(/^PMC/i, "") !== expected.pmcid.slice(3))) {
        throw new Error("unconfirmed article identity");
      }
    }
    for (const el of article.querySelectorAll("front, abstract, trans-abstract, ref-list, sub-article, response")) el.remove();
    for (const el of article.querySelectorAll("p, sec, title, label, caption, td, th, tr, break, list-item, fn, fig, table-wrap, disp-quote")) {
      el.before(" ");
      el.after(" ");
    }
    if (!article.querySelector("body")?.textContent?.trim()) throw new Error("empty article body");
    return whitespace(article.textContent ?? "");
  } finally {
    dom.window.close();
  }
}

/** Never join ellipsis fragments, reorder numbers, change signs or fold case.
 * A partial digit sequence at either end must not turn 120 into 12. */
export function matchesFullTextSpan(text: string, normalizedArticle: string): boolean {
  const span = whitespace(text);
  if (!span) return false;
  for (let i = normalizedArticle.indexOf(span); i >= 0; i = normalizedArticle.indexOf(span, i + 1)) {
    if (/^\d/.test(span) && /\d/.test(normalizedArticle[i - 1] ?? "")) continue;
    if (/\d$/.test(span) && /\d/.test(normalizedArticle[i + span.length] ?? "")) continue;
    return true;
  }
  return false;
}

function loadPapers() {
  const dir = resolve("src/data");
  const papers = new Map<string, Span[]>();
  for (const file of readdirSync(dir).filter(f => /^paper-results-fulltext-.*-2026-12\.json$/.test(f)).sort()) {
    const batch: Record<string, Span[]> = JSON.parse(readFileSync(resolve(dir, file), "utf8"));
    for (const [pmid, results] of Object.entries(batch)) {
      const spans = results.filter(r => r.source.section !== "abstract");
      if (spans.length) papers.set(pmid, [...papers.get(pmid) ?? [], ...spans]);
    }
  }
  if (!papers.size) throw new Error("No full-text result batches found");
  return [...papers].sort(([a], [b]) => Number(a) - Number(b));
}

async function fetchArticle(id: DocumentId, request: RequestXml) {
  const errors: string[] = [];
  const urls = [
    "https://www.ebi.ac.uk/europepmc/webservices/rest/" + id.pmcid + "/fullTextXML",
    "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&retmode=xml&tool=onco-spans&id=" + id.pmcid.slice(3),
  ];
  for (const url of urls) {
    try {
      const res = await request(url, { headers: { "User-Agent": "OnCo-fulltext-span-audit/1.0" }, signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const text = normalizeFullTextXml(await res.text(), id);
      return { text, provider: new URL(url).hostname };
    } catch (error) {
      errors.push(new URL(url).hostname + " " + (error instanceof Error ? error.message : "fetch error").slice(0, 100));
    }
  }
  return { error: errors.join(", ") };
}

export async function verifyPaper(pmid: string, spans: Span[], request: RequestXml = fetch) {
  const documents = new Map<string, Awaited<ReturnType<typeof fetchArticle>>>();
  const checks = [];
  for (const { id, source } of spans) {
    if (source.section === "abstract") continue;
    const pmcid = /\bPMC\d+\b/i.exec(source.url ?? "")?.[0].toUpperCase();
    if (pmcid && !documents.has(pmcid)) documents.set(pmcid, await fetchArticle({ pmid, pmcid }, request));
    const doc = pmcid ? documents.get(pmcid) : undefined;
    const status: Status = !doc?.text ? "xml-unavailable" : matchesFullTextSpan(source.text, doc.text) ? "matched" : "mismatch";
    checks.push({ pmid, pmcid, result: id, location: source.location, status, provider: doc?.provider,
      reason: pmcid ? doc?.error : "no PMCID in source URL" });
  }
  return checks;
}

async function main() {
  const { values } = parseArgs({ options: { limit: { type: "string" }, json: { type: "boolean" } } });
  if (values.limit !== undefined && (!/^\d+$/.test(values.limit) || !Number.isSafeInteger(Number(values.limit)))) {
    throw new Error("Expected --limit <non-negative paper count>");
  }
  const all = loadPapers();
  const papers = all.slice(0, values.limit === undefined ? all.length : Number(values.limit));
  // Allow slow responses to overlap, spacing request starts across both providers.
  let ready = Promise.resolve();
  const request: RequestXml = async (url, init) => {
    const turn = ready;
    ready = turn.then(() => delay(400));
    await turn;
    return fetch(url, init);
  };
  const checks = [];
  for (let i = 0; i < papers.length; i += 3) {
    const batch = await Promise.all(papers.slice(i, i + 3).map(([pmid, spans]) => verifyPaper(pmid, spans, request)));
    for (const results of batch) {
      checks.push(...results);
      if (!values.json) for (const c of results) {
        if (c.status !== "matched") console.log([c.status, c.pmid, c.pmcid, c.result, c.location, c.reason].join("\t"));
      }
    }
  }
  const totals = { papers: papers.length, availablePapers: all.length, spans: checks.length, matched: 0, mismatch: 0, "xml-unavailable": 0 };
  for (const c of checks) totals[c.status]++;
  if (values.json) console.log(JSON.stringify({ totals, checks }, null, 2));
  else console.log(JSON.stringify(totals));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch(error => { console.error(error); process.exitCode = 1; });
}
