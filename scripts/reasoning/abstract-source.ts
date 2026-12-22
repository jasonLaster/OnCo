/** Read the same identified abstract for planning, worker preflight and independent span checks.
 * npx tsx scripts/reasoning/abstract-source.ts --pins PMID:provider:sha256,... [--check-batch FILE]
 * Never cache abstracts or include their text in a receipt.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { flatSourceQuote, markPowers } from "./jats-text";
import { resultLocator, type HeaderQuote } from "./result-locator";

type Provider = "europepmc" | "pubmed";
type Pin = { provider: Provider; sha256: string };
type Request = (url: string, init: RequestInit) => Promise<Response>;
export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

export function parsePins(value: string) {
  const pins = new Map<string, Pin>();
  for (const item of value.split(",")) {
    const [pmid, provider, hash, extra] = item.split(":");
    if (!/^[1-9]\d*$/.test(pmid) || (provider !== "europepmc" && provider !== "pubmed") ||
        !/^[a-f0-9]{64}$/.test(hash) || extra !== undefined || pins.has(pmid)) throw Error("Expected distinct PMID:provider:sha256 pins");
    pins.set(pmid, { provider, sha256: hash });
  }
  return pins;
}

type Metadata = { pmcid?: string; authorManuscript?: boolean };
type ReviewMetadata = { pmcid?: string; headedText?: string };
// The pinned text and hash keep the flattened spelling; `marked` writes powers of ten as 10^9.
type Marked = { marked?: string };
type Hit = { source: string; pmid: string; pmcid?: string; authMan?: string; abstractText?: string };

async function readAbstract(pmid: string, provider: Provider, request: Request, metadata: Metadata, review?: ReviewMetadata, out: Marked = {}) {
  const { JSDOM } = await import("jsdom");
  const url = provider === "europepmc"
    ? `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:${pmid}%20AND%20SRC:MED&resultType=core&format=json`
    : `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&tool=onco-spans&id=${pmid}`;
  const res = await request(url, { headers: { "User-Agent": "OnCo-abstract-span-audit/1.0" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw Error("HTTP " + res.status);
  if (provider === "europepmc") {
    const data = await res.json() as { resultList?: { result?: Hit[] } };
    const hit = data.resultList?.result?.find(r => r.source === "MED" && r.pmid === pmid);
    if (!hit) throw Error("unconfirmed PMID");
    if (hit.pmcid && /^PMC[1-9]\d*$/.test(hit.pmcid)) metadata.pmcid = hit.pmcid;
    if (hit.authMan === "Y") metadata.authorManuscript = true;
    // Exclude section labels. Decode inline markup once and preserve punctuation and internal whitespace.
    const fragment = JSDOM.fragment(hit.abstractText ?? "");
    for (const br of fragment.querySelectorAll("br, p")) br.before(" ");
    const headings = fragment.querySelectorAll("h4");
    if (review && headings.length) {
      // Retain the printed labels separately for reviews. Don't invent a colon
      // or uppercase a label. Existing abstract pins exclude headings.
      const headed = fragment.cloneNode(true) as DocumentFragment;
      for (const h of headed.querySelectorAll("h4")) {
        h.before(" ");
        h.after(" ");
      }
      review.headedText = headed.textContent?.trim();
    }
    for (const heading of headings) heading.replaceWith(" ");
    const flat = fragment.textContent?.trim();
    markPowers(fragment);
    out.marked = fragment.textContent?.trim();
    return flat;
  }
  const dom = new JSDOM(await res.text(), { contentType: "text/xml" });
  try {
    const article = [...dom.window.document.querySelectorAll("PubmedArticle")]
      .find(el => el.querySelector(":scope > MedlineCitation > PMID")?.textContent?.trim() === pmid);
    if (!article) throw Error("unconfirmed PMID");
    const ids = article.querySelector(":scope > PubmedData > ArticleIdList");
    const pmcid = ids?.querySelector('ArticleId[IdType="pmc"]')?.textContent?.trim();
    if (pmcid && /^PMC[1-9]\d*$/.test(pmcid)) metadata.pmcid = pmcid;
    if (ids?.querySelector('ArticleId[IdType="mid"]')?.textContent?.trim()) metadata.authorManuscript = true;
    const parts = [...article.querySelectorAll(":scope > MedlineCitation > Article > Abstract > AbstractText")];
    const read = () => parts.map(part => part.textContent?.trim()).filter(Boolean).join(" ");
    const flat = read();
    for (const part of parts) markPowers(part);
    out.marked = read();
    return flat;
  } finally { dom.window.close(); }
}

/** Europe PMC can omit the PMCID even when PubMed links the paper to a full article. */
export async function pubmedPmcid(pmid: string, request: Request = fetch) {
  if (!/^[1-9]\d*$/.test(pmid)) throw Error("Invalid PMID");
  const metadata: Metadata = {};
  await readAbstract(pmid, "pubmed", request, metadata);
  return metadata.pmcid;
}

export async function fetchAbstract(pmid: string, request: Request = fetch, pin?: Pin, review?: ReviewMetadata) {
  if (!/^[1-9]\d*$/.test(pmid)) throw Error("Invalid PMID");
  const metadata: Metadata = {}, errors: string[] = [];
  const providers: Provider[] = pin ? [pin.provider] : ["europepmc", "pubmed"];
  for (const provider of providers) {
    try {
      const out: Marked = {};
      const text = await readAbstract(pmid, provider, request, metadata, review, out);
      // An identified article may have full text but no abstract.
      if (review) review.pmcid = metadata.pmcid;
      if (!text) throw Error("empty abstract");
      const hash = sha256(text);
      if (pin && hash !== pin.sha256) throw Error("abstract SHA-256 differs from assignment");
      return { ...metadata, text, ...(out.marked && { marked: out.marked }), provider, sha256: hash } as
        Metadata & Marked & { text: string; provider: Provider; sha256: string };
    } catch (error) {
      errors.push(provider + ": " + (error instanceof Error ? error.message : "fetch failed"));
    }
  }
  throw Error(`PMID ${pmid} abstract unavailable (${errors.join(", ")})`);
}

type Quote = { text: string; location?: string };
export type AbstractRow = { source: Quote & { section: string; tableHeader?: string }; context?: Quote;
  sourceConflict?: Quote; contextHeader?: HeaderQuote };

export function abstractQuotes(id: string, row: AbstractRow) {
  return [{ id, ...row.source },
    ...(row.context ? [{ id: id + "#context", ...row.context }] : []),
    ...(row.sourceConflict ? [{ id: id + "#sourceConflict", ...row.sourceConflict }] : [])];
}

export function checkAbstractRow(pmid: string, id: string, row: AbstractRow, doc: Awaited<ReturnType<typeof fetchAbstract>>) {
  const valid = row.source.section === "abstract" && !row.contextHeader && !row.source.tableHeader;
  return abstractQuotes(id, row).map(({ id: result, location, text }) => ({
    pmid, pmcid: doc.pmcid, provider: doc.provider, sha256: doc.sha256, result, location, quoteHash: sha256(text),
    status: valid && (!location || /^abstract\b/i.test(location)) && text.trim() && (doc.text.includes(text) || !!doc.marked?.includes(text) || doc.text.includes(flatSourceQuote(text)))
      ? "matched-abstract" as const : "mismatch" as const,
  }));
}

async function main() {
  const { values } = parseArgs({ options: { pins: { type: "string" }, "check-batch": { type: "string" } } });
  const pins = parsePins(values.pins ?? "");
  const file = values["check-batch"];
  const batch: Record<string, (AbstractRow & { id?: string })[]> | undefined = file ? JSON.parse(readFileSync(file, "utf8")) : undefined;
  if (batch && !Object.values(batch).some(rows => rows.length)) throw Error("No abstract results to check");
  for (const pmid of batch ? Object.keys(batch) : pins.keys()) {
    const pin = pins.get(pmid);
    if (!pin) throw Error("Unassigned PMID " + pmid);
    const doc = await fetchAbstract(pmid, fetch, pin);
    if (file && batch) {
      for (const [i, row] of batch[pmid].entries()) {
        for (const c of checkAbstractRow(pmid, resultLocator(row.id, file, pmid, i), row, doc)) {
          if (c.status === "mismatch") { console.error(pmid, c.result, c.status); process.exitCode = 1; }
        }
      }
    } else console.log(pmid, doc.provider, doc.sha256, "\n" + (doc.marked ?? doc.text));
    await delay(400);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
