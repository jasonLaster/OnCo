import { siteTargetEnrichments } from "@/lib/convex-site";

/**
 * Which 3D structure(s) to show on each product page.
 *
 *  - pubchem: resolved by compound name (or "cid:12345") to a PubChem 3D conformer SDF
 *             (falls back to the 2D record if no conformer exists).
 *  - pdb:     an RCSB entry; only the C-alpha backbone is kept (antibodies, proteins).
 *
 * `scripts/fetch-structures.ts` resolves these and writes public/structures/*.
 * The viewer never calls external services at runtime.
 * Loaded from the pinned Convex site dataset (`targetEnrichments`).
 */
export type StructureDef = { label: string; source: "pubchem" | "pdb"; query: string; note?: string };

function loadStructures(): Record<string, StructureDef[]> {
  const enrichments = siteTargetEnrichments() as Record<string, { structure?: StructureDef[] }>;
  const out: Record<string, StructureDef[]> = {};
  for (const [id, payload] of Object.entries(enrichments)) {
    if (payload.structure !== undefined) out[id] = payload.structure;
  }
  return out;
}

export const structures: Record<string, StructureDef[]> = loadStructures();
