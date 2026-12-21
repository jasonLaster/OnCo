import { siteTargetEnrichments } from "@/lib/convex-site";

/**
 * Human Protein Atlas rows (version 25.1, licence CC BY-SA 3.0, https://www.proteinatlas.org/about/licence) for targets:
 * RNA tissue, cancer and blood lineage specificity from proteinatlas.tsv; normal tissues with High (and Medium) antibody staining
 * at reliability Approved, Enhanced or Supported from normal_ihc_data.tsv; patients per staining level per cancer type from
 * cancer_data.tsv (rows with any Medium or High staining). Rendered as "Where it is found" on target pages.
 * Loaded from the pinned Convex site dataset (`targetEnrichments`).
 */

export const TARGET_EXPRESSION_HPA_VERSION = "25.1";
export const TARGET_EXPRESSION_HPA_LICENCE = "CC BY-SA 3.0";
export const TARGET_EXPRESSION_HPA_LICENCE_URL = "https://www.proteinatlas.org/about/licence";

export type HpaEnriched = { name: string; value: number };
export type HpaGeneExpression = {
  symbol: string; ensembl: string; uniprot?: string;
  proteinClass: string[];
  rnaTissue: { specificity: string; distribution: string; enriched: HpaEnriched[] };
  rnaCancer: { specificity: string; distribution: string; enriched: HpaEnriched[] };
  bloodLineage: { specificity: string; distribution: string; enriched: HpaEnriched[] };
  normalHigh: { tissue: string; cellType: string }[];
  normalMedium: string[];
  cancers: { cancer: string; high: number; medium: number; low: number; notDetected: number }[];
};
export type TargetHpaExpression = { version: string; licence: string; genes: HpaGeneExpression[] };

function loadTargetExpressionHpa(): Record<string, TargetHpaExpression> {
  const enrichments = siteTargetEnrichments() as Record<string, { hpa?: TargetHpaExpression }>;
  const out: Record<string, TargetHpaExpression> = {};
  for (const [id, payload] of Object.entries(enrichments)) {
    if (payload.hpa !== undefined) out[id] = payload.hpa;
  }
  return out;
}

export const targetExpressionHpa: Record<string, TargetHpaExpression> = loadTargetExpressionHpa();
