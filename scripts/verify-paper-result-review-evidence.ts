/**
 * npx tsx scripts/verify-paper-result-review-evidence.ts [--json] [PMID ...]
 * Check every quoted decision independently, including optional evidence. A missing
 * article is reported separately from a quote absent from the available text.
 */
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { PaperReview } from "../src/lib/paper-result-v2";
import { readReviews } from "./migrate-paper-results-v2";
import { flatSourceQuote } from "./reasoning/jats-text";
import { fetchAbstract, pubmedPmcid, sha256 as digest } from "./reasoning/abstract-source";
import { fetchArticle, matchesLiteralSpan } from "./reasoning/verify-fulltext-spans";

const whitespace = (s: string) => s.replace(/\s+/gu, " ").trim();
type Source = { section: "abstract" | "full-text"; provider: string; sha256: string; text: string; withHeadings?: boolean };
type Request = (url: string, init: RequestInit) => Promise<Response>;

export async function reviewSources(pmid: string, request: Request = fetch, review?: PaperReview) {
  const metadata: { pmcid?: string; headedText?: string } = {};
  const sources: Source[] = [];
  const errors: string[] = [];
  try {
    const { text, marked, provider, sha256 } = await fetchAbstract(pmid, request, undefined, metadata);
    sources.push({ section: "abstract", provider, sha256, text });
    if (marked && marked !== text) sources.push({ section: "abstract", provider, sha256, text: marked });
  } catch (error) {
    errors.push(String(error));
  }
  let { pmcid } = metadata;
  const { headedText } = metadata;
  if (headedText) sources.push({ section: "abstract", provider: "europepmc", withHeadings: true,
    text: headedText, sha256: digest(headedText) });
  // Only request the full article when the indexed abstract leaves a quote unresolved.
  const needsArticle = !review || checkEvidence(review, sources).some(r => r.status !== "found");
  if (needsArticle && !pmcid && sources[0]?.provider === "europepmc") {
    try {
      pmcid = await pubmedPmcid(pmid, request);
    } catch (error) {
      errors.push(String(error));
    }
  }
  if (needsArticle && pmcid) {
    const full = await fetchArticle({ pmid, pmcid }, request);
    if (full.article) {
      const { provider, sha256, article } = full;
      for (const text of article.abstracts) sources.push({ section: "abstract", provider, sha256, text });
      sources.push({ section: "full-text", provider, sha256, text: article.verbatim });
      // The same article with powers of ten written as 10^9.
      if (article.text.includes("10^")) sources.push({ section: "full-text", provider, sha256, text: article.text });
    } else errors.push(full.error);
  }
  return { pmid, pmcid, sources, errors };
}

export function checkEvidence(review: PaperReview, sources: Source[]) {
  const texts = sources.map(s => ({ ...s, text: whitespace(s.text) })).filter(s => s.text);
  return (["groups", "endpoints"] as const).flatMap(kind =>
    Object.entries(review[kind] ?? {}).flatMap(([label, { decision, evidence }]) => {
      if (evidence === undefined) return [];
      const quote = whitespace(evidence);
      const match = texts.find(s => matchesLiteralSpan(quote, s.text) || matchesLiteralSpan(flatSourceQuote(quote), s.text));
      const status: "found" | "not-found" | "no-text-available" = match ? "found" : texts.length ? "not-found" : "no-text-available";
      return [{ pmid: review.pmid, kind, label, decision, evidence, status,
        section: match?.section, provider: match?.provider, sha256: match?.sha256, withHeadings: match?.withHeadings }];
    }));
}

async function main() {
  const { values, positionals } = parseArgs({ options: { json: { type: "boolean" } }, allowPositionals: true });
  const reviews = readReviews();
  const ids = positionals.length ? [...new Set(positionals)] : Object.keys(reviews);
  if (!ids.length || ids.some(id => !Object.hasOwn(reviews, id))) throw Error("Expected existing review PMIDs");
  // As in verify-fulltext-spans, overlap slow responses but space request starts.
  const ready = new Map<string, Promise<void>>();
  const request: Request = async (url, init) => {
    const host = new URL(url).hostname;
    const turn = ready.get(host) ?? Promise.resolve();
    ready.set(host, turn.then(() => delay(400)));
    await turn;
    return fetch(url, init);
  };
  // Let each worker pick up a new paper as soon as it finishes. One slow
  // provider should not hold back other workers. Preserve input order.
  async function verify(pmid: string) {
    const { pmcid, sources, errors } = await reviewSources(pmid, request, reviews[pmid]);
    const paper = { pmid, pmcid, errors, sources: sources.map(({ section, provider, sha256, withHeadings }) => ({ section, provider, sha256, withHeadings })) };
    return { paper, rows: checkEvidence(reviews[pmid], sources) };
  }
  const results: Awaited<ReturnType<typeof verify>>[] = [];
  let finished = 0;
  const queue = ids.entries();
  async function worker() {
    for (const [i, id] of queue) {
      results[i] = await verify(id);
      if (++finished % 25 === 0) console.error(`Checked ${finished} of ${ids.length} papers`);
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  const papers = results.map(r => r.paper);
  const checks = results.flatMap(r => r.rows);
  if (!values.json) for (const row of checks) console.log([row.pmid, row.kind, row.label, row.status].join("\t"));
  const totals = { papers: papers.length, decisions: checks.length, withHeadings: checks.filter(c => c.withHeadings).length, found: 0, "not-found": 0, "no-text-available": 0 };
  for (const row of checks) totals[row.status]++;
  const noTextPmids = papers.filter(p => !p.sources.length).map(p => p.pmid);
  if (values.json) console.log(JSON.stringify({ totals, noTextPmids, papers, checks }, null, 2));
  else console.log({ totals, noTextPmids });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch(error => { console.error(error); process.exitCode = 1; });
}
