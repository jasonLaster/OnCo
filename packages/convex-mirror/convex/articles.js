"use node";

import { actionGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { capArticle, parseAbstract, parseJats } from "./lib/jats.js";

const base = "https://www.ebi.ac.uk/europepmc/webservices/rest";
const read = makeFunctionReference("articleCache:read");
const write = makeFunctionReference("articleCache:write");

// Source URLs are identifiers only. Never request an arbitrary upstream URL.
function identifier({ pmid, pmcid, url = "" }) {
  if (/^\d{1,10}$/.test(pmid)) return pmid;
  if (/^PMC\d{1,10}$/i.test(pmcid)) return pmcid.toUpperCase();
  return (
    url.match(/\bPMC\d{1,10}\b/i)?.[0].toUpperCase() ??
    url.match(/(?:pubmed\.ncbi\.nlm\.nih\.gov|\/pubmed|\/MED)\/(\d{1,10})\b/i)?.[1]
  );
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
  args: { pmid: v.optional(v.string()), pmcid: v.optional(v.string()), url: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const key = identifier(args);
    if (!key) return null;
    const entry = await ctx.runQuery(read, { key });
    const previous = entry && JSON.parse(entry.payloadJson);
    const ttl = previous?.sourceKind === "pmc-fulltext" ? 7 * 86400000 : 3600000;
    if (previous && Date.now() - entry.fetchedAt < ttl) return previous;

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
    if (!record && !full?.title) return previous || null;
    const pmid = record?.pmid || full?.pmid || "";
    const confirmedPmc = record?.pmcid || (full ? pmcid : "");
    const doi = record?.doi || full?.doi || "";
    const sections = full?.sections ?? [];
    const hasBody = sections.some(s => s.blocks.length);
    if (!hasBody && previous?.sourceKind === "pmc-fulltext") return previous;
    const article = capArticle({
      pmid,
      pmcid: confirmedPmc,
      doi,
      title: full?.title || parseAbstract(record?.title)[0]?.text || "",
      authors: record?.authorString || full?.authors || "",
      journal: record?.journalInfo?.journal?.title || full?.journal || "",
      year: record?.pubYear || full?.year || "",
      pubType: record?.pubTypeList?.pubType?.join(", ") || full?.pubType || "",
      isOpenAccess: record ? record.isOpenAccess === "Y" : hasBody,
      sourceKind: hasBody ? "pmc-fulltext" : "abstract-only",
      externalUrls: {
        ...(pmid && { pubmed: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }),
        ...(confirmedPmc && { pmc: "https://pmc.ncbi.nlm.nih.gov/articles/" + confirmedPmc + "/" }),
        ...(doi && { doi: "https://doi.org/" + doi }),
      },
      abstract: full?.abstract.length ? full.abstract : parseAbstract(record?.abstractText),
      sections,
    });
    // An open record without its XML usually indicates a temporary failure.
    // Let a retry reach Europe PMC immediately rather than caching that outage.
    if (confirmedPmc && article.isOpenAccess && !hasBody) return article;
    try {
      await ctx.runMutation(write, {
        key: pmid || confirmedPmc,
        ...(confirmedPmc && { pmcid: confirmedPmc }),
        payloadJson: JSON.stringify(article),
      });
    } catch {
      console.warn("Could not cache Europe PMC article", key);
    }
    return article;
  },
});
