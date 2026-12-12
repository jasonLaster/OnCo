import type { ModelInputInput } from "@/lib/reasoning/argument";
import { all } from "./cohorts";

function ratio(id: string, label: string, value: number): ModelInputInput {
  return { id: all("input-" + id), use: "all-treatment-decision", label, values: [value], basis: "claim", claim: all(id) };
}
export const inputs: ModelInputInput[] = [
  ratio("e1910-os", "Death hazard ratio for adding blinatumomab to consolidation chemotherapy", 0.41),
  ratio("tower-os", "Death hazard ratio for blinatumomab versus chemotherapy after relapse", 0.71),
  ratio("inovate-os", "Death hazard ratio for inotuzumab ozogamicin versus chemotherapy after relapse", 0.75),
];
