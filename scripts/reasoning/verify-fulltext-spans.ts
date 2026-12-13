/**
 * npx tsx scripts/reasoning/verify-fulltext-spans.ts [--pmid 34380663,35864254] [--limit 25] [--json]
 * Repeat --pmid to add IDs. Apply the limit after filtering in corpus order.
 * Read-only audit. One check per non-abstract result, even for shared spans.
 * A table match checks cell order, not the interpretation of merged headings.
 * Figure and appendix locations are leads, never verified quotes.
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";

type Span = { id: string; source: { section: string; text: string; url?: string; location?: string } };
type DocumentId = { pmid: string; pmcid: string };
type Status = "matched-body" | "matched-table" | "matched-footnote" | "mismatch"
  | "in-supplementary-appendix" | "in-figure" | "xml-unavailable";
type RequestXml = (url: string, init: RequestInit) => Promise<Response>;
const normalize = (s: string) => s.replace(/\s+/gu, " ").trim()
  .replace(/[‐‑‒–—−]/gu, "-").replace(/(\d)[·⋅](?=\d)/g, "$1.");
// JATS may wrap an interval after its comma (e.g. 0.56,<break/>1.93).
// Keep the comma and every digit. Never collapse spaces inside digit groups.
export const tableText = (s: string) => normalize(s).replace(/(\d+\.\d+), +(?=[+-]?\d+\.\d+)/g, "$1,");
const content = (el: Element | null) => normalize(el?.textContent ?? "");

// The JATS manifest can contain several files. Keep all candidates rather than
// attributing an appendix to the first link (which might be the protocol).
function manifest(article: Element) {
  const files = new Map<string, { href: string; label?: string }>();
  for (const item of article.querySelectorAll("supplementary-material")) {
    const label = content(item.querySelector("label, caption > title")) || undefined;
    for (const link of [item, ...item.querySelectorAll("media, ext-link, graphic")]) {
      const href = link.getAttribute("xlink:href") || link.getAttribute("href");
      if (href && !files.get(href)?.label) files.set(href, { label, href });
    }
  }
  return [...files.values()];
}

export function readTable(wrap: Element) {
  const label = content(wrap.querySelector(":scope > label"));
  const number = /\bTable\s*(\d+[a-z]?)\b/i.exec(label)?.[1]?.toLowerCase();
  const notes = [...wrap.querySelectorAll("fn")].map(content);
  for (const fn of wrap.querySelectorAll("fn")) fn.remove();
  for (const foot of wrap.querySelectorAll("table-wrap-foot")) {
    if (content(foot)) notes.push(content(foot));
    foot.remove();
  }
  // JATS allows tr directly in table as well as within thead/tbody/tfoot.
  const rows = [...wrap.querySelectorAll("tr")].map(row =>
    [...row.querySelectorAll(":scope > th, :scope > td")].map(cell => tableText(cell.textContent ?? "")));
  return { number, notes, rows, text: normalize(rows.flat().join(" ")) };
}

/** Parse once per article. Separate structures before searching so that a
 * row, footnote, figure caption or supplement title cannot count as prose. */
function parseArticle(xml: string, expected?: DocumentId) {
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
    for (const el of article.querySelectorAll("abstract, trans-abstract, ref-list, sub-article, response")) el.remove();
    const supplements = manifest(article);
    article.querySelector("front")?.remove();
    for (const el of article.querySelectorAll("p, sec, title, label, caption, td, th, tr, break, list-item, fn, fig, table-wrap, disp-quote")) {
      el.before(" ");
      el.after(" ");
    }
    if (!content(article.querySelector("body"))) throw new Error("empty article body");
    const text = content(article);
    for (const el of article.querySelectorAll("fig, supplementary-material")) el.replaceWith("\0");
    const tables = [...article.querySelectorAll("table-wrap")].map(readTable);
    for (const wrap of article.querySelectorAll("table-wrap")) wrap.replaceWith("\0");
    const notes = [...article.querySelectorAll("fn")].map(content);
    for (const fn of article.querySelectorAll("fn")) fn.replaceWith("\0");
    return { text, body: content(article.querySelector("body")), tables, notes, supplements };
  } finally {
    dom.window.close();
  }
}

export function normalizeFullTextXml(xml: string, expected?: DocumentId): string {
  return parseArticle(xml, expected).text;
}

/** Never join ellipsis fragments, reorder numbers, change signs or fold case.
 * A partial digit sequence at either end must not turn 120 into 12. */
export function matchesFullTextSpan(text: string, normalizedArticle: string): boolean {
  const span = normalize(text);
  if (!span) return false;
  for (let i = normalizedArticle.indexOf(span); i >= 0; i = normalizedArticle.indexOf(span, i + 1)) {
    const before = normalizedArticle.slice(0, i);
    const after = normalizedArticle.slice(i + span.length);
    if (/^[\p{L}\d]/u.test(span) && /[\p{L}\d]$/u.test(before)) continue;
    if (/[\p{L}\d]$/u.test(span) && /^[\p{L}\d]/u.test(after)) continue;
    if (/^\d/.test(span) && /(?:[+.-]|\d,)$/.test(before)) continue;
    if (/^\.\d/.test(span) && /[+\d-]$/.test(before)) continue;
    if (/\d$/.test(span) && /^[.,]\d/.test(after)) continue;
    return true;
  }
  return false;
}

function classify(source: Span["source"], article: ReturnType<typeof parseArticle>): Status {
  const { location = "", text } = source;
  const appendix = /\b(?:appendix|appendices|supplements?|supplementa(?:ry|l)|additional files?|extended data|online[- ](?:only|resources?|data)|web[- ]?(?:appendix|tables?|figures?)|e(?:tables?|figures?|figs?|appendix)(?:\d+[a-z]?)?|(?:tables?|figures?|figs?\.?)\s+(?:S|[SE]\d+[a-z]?))\b/i;
  const figure = /\b(?:figures?|figs?)\b/i;
  // "Results, ... Figure 2" can quote actual prose. A primary figure or
  // appendix locator, however, must not match a coincidental value elsewhere.
  const primary = location.split(/[,;:]/, 1)[0];
  if (appendix.test(primary)) return "in-supplementary-appendix";
  if (/^\s*fig(?:ure)?s?\b/i.test(primary)) return "in-figure";
  const table = /^\s*table\b/i.test(location);
  const number = /^\s*table\s*(\d+[a-z]?)\b/i.exec(location)?.[1]?.toLowerCase();
  const tables = article.tables.filter(t => !number || !t.number || t.number === number);
  const footnote = /\b(?:footnotes?|fn)\b/i.test(location);
  if (!table && !footnote && !text.includes("|") && matchesFullTextSpan(text, article.body)) return "matched-body";
  const matchesNote = (note: string) => matchesFullTextSpan(footnote ? text.replaceAll("|", " ") : text, note);
  if (tables.some(t => t.notes.some(matchesNote)) || (!table && article.notes.some(matchesNote))) return "matched-footnote";
  if (footnote) return "mismatch";
  if (text.includes("|")) {
    const cells = text.split("|").map(tableText);
    if (cells.some(Boolean) && tables.some(t => t.rows.some(row =>
      row.some((_, i) => cells.every((cell, j) => row[i + j] === cell))))) return "matched-table";
  } else {
    const span = tableText(text);
    if (tables.some(t => matchesFullTextSpan(span, t.text))) return "matched-table";
  }
  if (appendix.test(location)) return "in-supplementary-appendix";
  return figure.test(location) ? "in-figure" : "mismatch";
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
      const article = parseArticle(await res.text(), id);
      return { article, provider: new URL(url).hostname };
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
    const status: Status = doc?.article ? classify(source, doc.article) : "xml-unavailable";
    checks.push({ pmid, pmcid, result: id, location: source.location, status, provider: doc?.provider,
      supplements: status === "in-supplementary-appendix" ? doc?.article?.supplements : undefined,
      reason: pmcid ? doc?.error : "no PMCID in source URL" });
  }
  return checks;
}

export function selectPapers(all: [string, Span[]][], args: string[]) {
  const { values } = parseArgs({ args, options: {
    pmid: { type: "string", multiple: true }, limit: { type: "string" }, json: { type: "boolean" },
  } });
  if (values.limit !== undefined && (!/^\d+$/.test(values.limit) || !Number.isSafeInteger(Number(values.limit)))) {
    throw new Error("Expected --limit <non-negative paper count>");
  }
  const ids = values.pmid?.flatMap(value => value.split(",").map(id => id.trim()));
  if (ids?.some(id => !/^[1-9]\d*$/.test(id))) throw new Error("Expected --pmid <id1,id2,...>");
  const requested = ids && new Set(ids);
  const selected = requested ? all.filter(([id]) => requested.has(id)) : all;
  return { papers: selected.slice(0, values.limit === undefined ? selected.length : Number(values.limit)), json: values.json };
}

async function main() {
  const all = loadPapers();
  const { papers, json } = selectPapers(all, process.argv.slice(2));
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
      if (!json) for (const c of results) {
        if (!c.status.startsWith("matched-")) console.log([c.status, c.pmid, c.pmcid, c.result, c.location, c.reason, c.supplements?.map(s => s.href).join(", ")].join("\t"));
      }
    }
  }
  const totals = { papers: papers.length, availablePapers: all.length, spans: checks.length, matched: 0,
    "matched-body": 0, "matched-table": 0, "matched-footnote": 0, "in-figure": 0,
    "in-supplementary-appendix": 0, mismatch: 0, "xml-unavailable": 0 };
  for (const c of checks) {
    totals[c.status]++;
    if (c.status.startsWith("matched-")) totals.matched++;
  }
  if (json) console.log(JSON.stringify({ totals, checks }, null, 2));
  else console.log(JSON.stringify(totals));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch(error => { console.error(error); process.exitCode = 1; });
}
