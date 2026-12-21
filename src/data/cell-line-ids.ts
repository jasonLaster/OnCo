import { siteTargetEnrichments } from "@/lib/convex-site";

/**
 * Cell-line identifiers keyed by Cellosaurus name. Derived from the Cellosaurus API
 * (accession, DepMap cross-reference, NCIt disease, species).
 * Loaded from the pinned Convex site dataset (`targetEnrichments`).
 */
export type CellLineIds = { cellosaurus: string; depmap?: string; disease?: string; species?: string };

export const CELL_LINE_IDS_GENERATED = "2026-09-09";

function loadCellLineIds(): Record<string, CellLineIds> {
  const enrichments = siteTargetEnrichments() as Record<string, { cellLine?: CellLineIds }>;
  const out: Record<string, CellLineIds> = {};
  for (const [id, payload] of Object.entries(enrichments)) {
    if (payload.cellLine !== undefined) out[id] = payload.cellLine;
  }
  return out;
}

export const CELL_LINE_IDS: Record<string, CellLineIds> = loadCellLineIds();
