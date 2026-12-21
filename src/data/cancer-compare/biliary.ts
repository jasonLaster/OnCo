import { siteContentData } from "@/lib/convex-site";
import type { CompareCell, CompareSet, CompareSource } from "@/lib/cancer-compare";

const _data = siteContentData<{
  biliaryCompareSet: CompareSet;
}>("matrix/cancer-compare-biliary");

export const biliaryCompareSet: CompareSet = _data.biliaryCompareSet;
