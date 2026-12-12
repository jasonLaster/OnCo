import type { ModelInputInput } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function ratio(key: string, label: string, value: number): ModelInputInput {
  return { id: id("input-" + key), use: "gist-treatment-decision", label, values: [value], basis: "claim", claim: id(key) };
}

export const inputs = [
  ratio("ssg-os", "Death hazard ratio with three years versus one year of adjuvant imatinib", 0.55),
  ratio("meta-exon9", "Adjusted progression or death hazard ratio for higher-dose imatinib in KIT exon nine disease", 0.58),
  ratio("intrigue-pfs", "Progression or death hazard ratio for ripretinib versus sunitinib overall", 1.05),
  ratio("grid-pfs", "Progression or death hazard ratio for regorafenib versus placebo", 0.27),
  ratio("invictus-pfs", "Progression or death hazard ratio for ripretinib versus placebo", 0.15),
];
