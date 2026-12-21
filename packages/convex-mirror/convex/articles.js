"use node";

import { actionGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { buildArticle, parseJats } from "./lib/jats.js";

const base = "https://www.ebi.ac.uk/europepmc/webservices/rest";
const read = makeFunctionReference("articleCache:read");
const write = makeFunctionReference("articleCache:write");

// Source URLs are identifiers only. Never request an arbitrary upstream URL.
function identifier({ pmid, pmcid, doi, url = "" }) {
  if (/^\d{1,10}$/.test(pmid)) return pmid;
  if (/^PMC\d{1,10}$/i.test(pmcid)) return pmcid.toUpperCase();
  const fromUrl =
    url.match(/\bPMC\d{1,10}\b/i)?.[0].toUpperCase() ??
    url.match(/(?:pubmed\.ncbi\.nlm\.nih\.gov|\/pubmed|\/MED)\/(\d{1,10})\b/i)?.[1];
  if (fromUrl) return fromUrl;
  const cleanDoi = typeof doi === "string" ? doi.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "") : "";
  if (/^10\.\d{4,9}\/\S{1,200}$/.test(cleanDoi)) return "doi:" + cleanDoi.toLowerCase();
  return undefined;
}

async function request(path, format) {
  try {
    // Full-text downloads can take considerably longer than metadata lookups.
    const res = await fetch(base + path, { signal: AbortSignal.timeout(format === "text" ? 20000 : 9000) });
    if (res.ok) return await res[format]();
  } catch {
    // The second endpoint can still supply metadata or the abstract.
  }
}

export const getArticle = actionGeneric({
  args: {
    pmid: v.optional(v.string()),
    pmcid: v.optional(v.string()),
    doi: v.optional(v.string()),
    url: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const key = identifier(args);
    if (!key) return null;
    const entry = await ctx.runQuery(read, { key });
    const previous = entry && JSON.parse(entry.payloadJson);
    // Resolve download URLs at read time, never serialize them into the cache.
    const withPdf = async article =>
      entry?.pdfStorageId
        ? {
            ...article,
            pdfUrl: await ctx.storage.getUrl(entry.pdfStorageId),
            pdfBytes: entry.pdfBytes,
            pdfStatus: entry.pdfStatus,
          }
        : article;
    if (key.startsWith("doi:")) {
      if (previous) return withPdf(previous);
      const doi = key.slice(4);
      const response = await request(
        "/search?query=DOI:%22" + encodeURIComponent(doi) + "%22&format=json&resultType=core",
        "json",
      );
      const record = response?.resultList?.result?.find(r => r.doi?.toLowerCase() === doi);
      if (!record) return null;
      const pmcid = /^PMC\d+$/.test(record.pmcid) ? record.pmcid : "";
      let full;
      if (pmcid) {
        const xml = await request("/" + pmcid + "/fullTextXML", "text");
        if (xml) {
          const parsed = parseJats(xml);
          if (!parsed.pmcid || parsed.pmcid === pmcid) full = parsed;
        }
      }
      const article = buildArticle(record, full, pmcid);
      const cacheKey = article.pmid || article.pmcid || key;
      try {
        await ctx.runMutation(write, {
          key: cacheKey,
          ...(article.pmcid && { pmcid: article.pmcid }),
          payloadJson: JSON.stringify(article),
        });
      } catch {
        console.warn("Could not cache Europe PMC article", key);
      }
      return withPdf(article);
    }
    const ttl = previous?.sourceKind === "pmc-fulltext" ? 7 * 86400000 : 3600000;
    if (previous && Date.now() - entry.fetchedAt < ttl) return withPdf(previous);

    const byPmc = key.startsWith("PMC");
    const query = byPmc ? "PMCID:" + key : "EXT_ID:" + key + "%20AND%20SRC:MED";
    const hintedPmc = byPmc ? key : identifier({ pmcid: args.pmcid, url: args.url });
    const fetchXml = id => request("/" + id + "/fullTextXML", "text");
    // Start in parallel when the citation provides both identifiers. Check
    // the returned identifiers below before displaying or caching any text.
    const pending = hintedPmc?.startsWith("PMC") ? fetchXml(hintedPmc) : null;
    const response = await request("/search?query=" + query + "&format=json&resultType=core", "json");
    const record = response?.resultList?.result?.find(r => (byPmc ? r.pmcid : r.pmid) === key);
    const candidate = record?.pmcid || hintedPmc;
    const pmcid = /^PMC\d+$/.test(candidate) ? candidate : "";
    let full;
    if (pmcid) {
      const xml = await (pmcid === hintedPmc ? pending : fetchXml(pmcid));
      if (xml) {
        const parsed = parseJats(xml);
        const expected = byPmc ? record?.pmid : key;
        if (
          (!parsed.pmcid || parsed.pmcid === pmcid) &&
          (!expected || parsed.pmid === expected || (record?.pmcid === pmcid && !parsed.pmid))
        ) {
          full = parsed;
        }
      }
    }
    if (!record && !full?.title) return withPdf(previous || null);
    const article = buildArticle(record, full, pmcid);
    const { pmid, pmcid: confirmedPmc } = article;
    const hasBody = article.sourceKind === "pmc-fulltext";
    if (!hasBody && previous?.sourceKind === "pmc-fulltext") return withPdf(previous);
    // An open record without its XML usually indicates a temporary failure.
    // Let a retry reach Europe PMC immediately rather than caching that outage.
    if (confirmedPmc && article.isOpenAccess && !hasBody) return withPdf(article);
    try {
      await ctx.runMutation(write, {
        key: pmid || confirmedPmc,
        ...(confirmedPmc && { pmcid: confirmedPmc }),
        payloadJson: JSON.stringify(article),
      });
    } catch {
      console.warn("Could not cache Europe PMC article", key);
    }
    return withPdf(article);
  },
});
