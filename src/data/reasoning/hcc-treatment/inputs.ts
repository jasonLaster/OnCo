import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "hcc-input-" + id, use: "hcc-treatment-plan", label, values, basis: "claim", claim: "hcc-" + id };
}

// The active treatment comes first in each pair. Only current cuts feed the model.
export const inputs: ModelInputInput[] = [
  input("im150-os", "Atezolizumab plus bevacizumab updated overall survival HR", 0.66),
  input("im150-pfs", "Atezolizumab plus bevacizumab updated progression-free survival HR", 0.65),
  input("im150-safety", "Severe treatment-related events with atezolizumab plus bevacizumab versus sorafenib (%)", 43, 46),
  input("stride-safety", "STRIDE versus sorafenib, severe treatment-emergent events (%)", 50.5, 52.4),
  input("stride-os", "STRIDE updated survival HR and five-year survival versus sorafenib (%)", 0.76, 19.6, 9.4),
  input("durva-safety", "Durvalumab versus sorafenib, severe treatment-emergent events (%)", 37.1, 52.4),
  input("durva-os", "Durvalumab alone overall survival HR versus sorafenib", 0.86),
  input("cm9dw-os", "Nivolumab plus ipilimumab survival HR and three-year survival versus kinase inhibitors (%)", 0.79, 38, 24),
  input("cm9dw-early", "Nivolumab plus ipilimumab mortality HR over the first six months", 1.65),
  input("cm9dw-safety", "Severe treatment-related events with nivolumab plus ipilimumab versus kinase inhibitors (%)", 41, 42),
  input("reflect-safety", "Lenvatinib versus sorafenib, hypertension of any grade (%)", 42, 30),
  input("reflect-os", "Lenvatinib overall survival HR versus sorafenib", 0.92),
  input("leap-safety", "Pembrolizumab added to lenvatinib, severe rises in aspartate aminotransferase (%)", 7, 4),
  input("leap-os", "Pembrolizumab added to lenvatinib, overall survival HR", 0.84),
  input("leap-pfs", "Pembrolizumab added to lenvatinib, progression-free survival HR", 0.87),
  input("im050-rfs", "Adjuvant atezolizumab plus bevacizumab updated recurrence-free survival HR", 0.90),
  input("im050-os", "Adjuvant atezolizumab plus bevacizumab interim overall survival HR", 1.26),
  input("im050-safety", "Severe events with adjuvant atezolizumab plus bevacizumab versus surveillance (%)", 41, 13),
  input("emerald-pfs", "Durvalumab plus bevacizumab with TACE, progression-free survival HR", 0.77),
  input("emerald-durva-pfs", "Durvalumab alone with TACE, progression-free survival HR", 0.94),
];
