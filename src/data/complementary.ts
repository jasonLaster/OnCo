import { siteContentData } from "@/lib/convex-site";
import type { EntityInput, PaperInput, TechnologyInput } from "@/lib/schema";
import type { EvidenceGrade, Use } from "@/lib/complementary";

export type ComplementaryEntry = {
  /** Technology id (must exist in the graph). */
  id: string;
  grade: EvidenceGrade;
  uses: Use[];
  /** One plain sentence: what it is used for and what the evidence says. */
  line: string;
  /** Shortest honest guideline position, if a guideline speaks to it. */
  guideline?: string;
};

const _data = siteContentData<{
  complementary: EntityInput[];
  COMPLEMENTARY_INDEX: ComplementaryEntry[];
}>("catalog/complementary");

export const complementary: EntityInput[] = _data.complementary;
export const COMPLEMENTARY_INDEX: ComplementaryEntry[] = _data.COMPLEMENTARY_INDEX;
