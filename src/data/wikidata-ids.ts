import { siteTargetEnrichments } from "@/lib/convex-site";

/**
 * Wikidata item ids (QIDs) for OnCo records, keyed by record id.
 * Loaded from the pinned Convex site dataset (`targetEnrichments`).
 */
function loadWikidataIds(): Record<string, string> {
  const enrichments = siteTargetEnrichments() as Record<string, { wikidataId?: string }>;
  const out: Record<string, string> = {};
  for (const [id, payload] of Object.entries(enrichments)) {
    if (payload.wikidataId !== undefined) out[id] = payload.wikidataId;
  }
  return out;
}

export const wikidataIds: Record<string, string> = loadWikidataIds();

export const wikidataUrl = (qid: string) => `https://www.wikidata.org/wiki/${qid}`;
