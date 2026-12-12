import type { ModelInputInput } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function ratio(key: string, label: string, value: number): ModelInputInput {
  return { id: id("input-" + key), use: "soft-tissue-sarcoma-decision", label, values: [value], basis: "claim", claim: id(key) };
}
export const inputs = [
  ratio("strass-rfs", "Abdominal recurrence-free survival hazard ratio with preoperative radiation versus surgery alone", 1.01),
  ratio("eortc-os", "Death hazard ratio with added ifosfamide versus doxorubicin alone", 0.83),
  ratio("lms-os", "Adjusted death hazard ratio with the trabectedin strategy versus doxorubicin alone in leiomyosarcoma", 0.65),
  ratio("palette-pfs", "Progression or death hazard ratio with pazopanib versus placebo", 0.31),
  ratio("trab-pfs", "Progression or death hazard ratio with trabectedin versus dacarbazine", 0.55),
  ratio("eri-lipo-os", "Death hazard ratio with eribulin versus dacarbazine in the liposarcoma subgroup", 0.51),
];
