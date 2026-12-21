import { siteContentData } from "@/lib/convex-site";

/**
 * Mutation hotspot maps for the targets where the exact residue decides which drug works.
 *
 * One record per target: protein length (UniProt canonical isoform), named domains with residue boundaries, and the
 * hotspot residues or regions with what they do, how common they are where a sourced figure exists, and the products
 * in the corpus that address (or are defeated by) each one. `drugs` are drug ids; `refs` may add trials, papers,
 * ideas or terms. Frequencies are quoted from the source named on the row or on the record; rows without a figure
 * have none we could source, not zero. Domain boundaries follow UniProt/InterPro annotations and are approximate.
 *
 * Rendered by src/components/HotspotPlot.tsx on target dossiers.
 */
export type HotspotKind = "activating" | "resistance" | "loss-of-function" | "other";

export type Hotspot = {
  /** Display label, e.g. "G12C", "Exon 19 deletions", "ITD". */
  label: string;
  /** Residue position (midpoint for a region), in the numbering of the canonical isoform given on the record. */
  position: number;
  /** Optional end position for a region (insertions, deletions, ITD). */
  end?: number;
  kind: HotspotKind;
  frequency?: string;
  note: string;
  /** Products in the corpus that address this residue (or, for resistance mutations, still work against it). */
  drugs: string[];
  /** Products in the corpus that this residue defeats. */
  defeats?: string[];
  refs?: string[];
  source?: { label: string; url: string };
};

export type ProteinDomain = { name: string; start: number; end: number };

export type HotspotMap = {
  targetId: string;
  gene: string;
  uniprot: string;
  length: number;
  isoformNote?: string;
  domains: ProteinDomain[];
  hotspots: Hotspot[];
  sources: Array<{ label: string; url: string }>;
};

const _data = siteContentData<{
  hotspots: HotspotMap[];
}>("matrix/hotspots");

export const hotspots: HotspotMap[] = _data.hotspots;

export const hotspotsFor = (targetId: string): HotspotMap | undefined => hotspots.find((h) => h.targetId === targetId);
