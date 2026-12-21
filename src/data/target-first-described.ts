import { siteAuxObject } from "@/lib/convex-site";
import type { FirstDescribedRow } from "@/lib/first-described";

/**
 * Earliest sequence paper cited by UniProt for each target (CC BY 4.0).
 * Loaded from the pinned Convex site dataset (`siteContent`, `aux/target-first-described/part-*`).
 */
export const TARGET_FIRST_DESCRIBED: Record<string, FirstDescribedRow> =
  siteAuxObject<Record<string, FirstDescribedRow>>("target-first-described");
