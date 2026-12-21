import { siteTargetEnrichments } from "@/lib/convex-site";

/**
 * Assay registry rows (src/data/assays.ts) that describe the same product as a test record, so a readout page lists
 * the product once (src/lib/members.ts). Loaded from the pinned Convex site dataset (`targetEnrichments`).
 */
function loadAssayRecord(): Record<string, string> {
  const enrichments = siteTargetEnrichments() as Record<string, { assays?: string }>;
  const out: Record<string, string> = {};
  for (const [id, payload] of Object.entries(enrichments)) {
    if (payload.assays !== undefined) out[id] = payload.assays;
  }
  return out;
}

export const ASSAY_RECORD: Readonly<Record<string, string>> = loadAssayRecord();
