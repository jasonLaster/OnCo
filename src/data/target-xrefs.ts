import { siteTargetEnrichments } from "@/lib/convex-site";

/**
 * External identifiers for every target, keyed by target id. Derived from the HGNC REST API
 * (ids, Ensembl, UniProt, Entrez, COSMIC, OMIM, locus) and the ChEMBL REST API (target id).
 * Link builders live in src/components/XrefStrip.tsx.
 * Loaded from the pinned Convex site dataset (`targetEnrichments`).
 */
export type GeneXref = {
  symbol: string; name: string; hgnc: string; ensembl?: string; uniprot?: string; entrez?: string; chembl?: string; cosmic?: string; omim?: string; locus?: string;
};
export type TargetXref = { genes: GeneXref[] };

export const TARGET_XREFS_GENERATED = "2026-09-23";

function loadTargetXrefs(): Record<string, TargetXref> {
  const enrichments = siteTargetEnrichments() as Record<string, { xrefs?: TargetXref }>;
  const out: Record<string, TargetXref> = {};
  for (const [id, payload] of Object.entries(enrichments)) {
    if (payload.xrefs !== undefined) out[id] = payload.xrefs;
  }
  return out;
}

export const targetXrefs: Record<string, TargetXref> = loadTargetXrefs();
