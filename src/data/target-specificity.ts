import { siteAuxData, siteAuxObject } from "@/lib/convex-site";
import type { TargetDistribution, TargetSpecificity } from "@/lib/kinds";

/**
 * Target specificity and distribution across corpus targets with an approved or clinical-stage drug.
 * Loaded from the pinned Convex site dataset (`siteContent`, `aux/target-specificity/*`).
 * Human Protein Atlas data (version 25.1) is used under CC BY-SA 3.0.
 */
export const TARGET_SPECIFICITY_GENERATED: string =
  siteAuxData<{ generated: string }>("target-specificity/meta").generated;

export type TargetSpecificityRow = {
  specificity?: TargetSpecificity;
  distribution: TargetDistribution;
  tumourAgnostic?: true;
  specificityNote: string;
  specificitySources: { label: string; url: string; note?: string }[];
};

export const targetSpecificity: Record<string, TargetSpecificityRow> =
  siteAuxObject<Record<string, TargetSpecificityRow>>("target-specificity");
