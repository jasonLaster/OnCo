import type { ModelInputInput } from "@/lib/reasoning/argument";
import { chl } from "./cohorts";

function ratio(id: string, label: string, value: number): ModelInputInput {
  return { id: chl("input-" + id), use: "hodgkin-lymphoma-decision", label, values: [value], basis: "claim", claim: chl(id) };
}
export const inputs: ModelInputInput[] = [
  ratio("hd16-pfs", "Progression or death hazard ratio without involved-field radiotherapy after negative PET", 1.78),
  ratio("h10-pos", "Progression or death hazard ratio at the initial PET-positive escalation analysis", 0.42),
  ratio("swog-pfs", "Progression or death hazard ratio for nivolumab versus brentuximab vedotin with AVD", 0.45),
  ratio("hd21-pfs", "Progression or death hazard ratio for BrECADD versus escalated BEACOPP", 0.66),
  ratio("hd21-morbidity", "Risk ratio for treatment-related morbidity with BrECADD versus escalated BEACOPP", 0.72),
  ratio("echelon-os", "Death hazard ratio for brentuximab vedotin plus AVD versus ABVD", 0.59),
  ratio("aethera-pfs", "Progression or death hazard ratio at extended follow-up after transplant", 0.521),
  ratio("keynote-pfs", "Progression or death hazard ratio for pembrolizumab versus brentuximab vedotin", 0.65),
];
