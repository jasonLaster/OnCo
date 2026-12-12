import type { ModelInputInput } from "@/lib/reasoning/argument";
import { meso } from "./cohorts";
import { decisionId } from "./decision";

function estimate(id: string, label: string, value: number): ModelInputInput {
  return { id: meso("input-" + id), basis: "claim", claim: meso(id), label, values: [value], use: decisionId };
}

export const inputs: ModelInputInput[] = [
  estimate("cm-non", "Death hazard ratio for dual immunotherapy versus chemotherapy in non-epithelioid disease", 0.48),
  estimate("cm-epi", "Death hazard ratio for dual immunotherapy versus chemotherapy in epithelioid disease", 0.85),
  estimate("kn-non", "Death hazard ratio for adding pembrolizumab in non-epithelioid disease", 0.57),
  estimate("kn-epi", "Death hazard ratio for adding pembrolizumab in epithelioid disease", 0.89),
  estimate("maps-os", "Death hazard ratio for adding bevacizumab to cisplatin and pemetrexed", 0.77),
  estimate("mars-os", "Death hazard ratio before the survival curves crossed with added surgery", 1.28),
  estimate("beat-os", "Death hazard ratio for adding atezolizumab to bevacizumab and chemotherapy overall", 0.84),
  estimate("confirm-pfs", "Progression or death hazard ratio for nivolumab versus placebo after platinum", 0.65),
];
