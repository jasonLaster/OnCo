import type { ModelInputInput } from "@/lib/reasoning/argument";

// Hazard ratios compare the first-named group with the second in the claim. Survival refers to randomisation,
// and event-free survival to randomisation before surgery.
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "hn-input-" + claim, use: "hnscc-treatment-decision", label, values, basis: "claim", claim: "hn-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("k048-mono-cps20", "KEYNOTE-048 five-year survival HR, pembrolizumab alone, CPS 20 or more", 0.61),
  input("k048-mono-cps1", "KEYNOTE-048 five-year survival HR, pembrolizumab alone, CPS 1 or more", 0.74),
  input("k048-combo-total", "KEYNOTE-048 five-year survival HR and five-year survival (%), pembrolizumab with chemotherapy, all participants", 0.72, 16, 5.2),
  input("k048-combo-cps20", "KEYNOTE-048 five-year survival HR, pembrolizumab with chemotherapy, CPS 20 or more", 0.63),
  input("k048-combo-cps1", "KEYNOTE-048 five-year survival HR, pembrolizumab with chemotherapy, CPS 1 or more", 0.65),
  input("k048-safety", "KEYNOTE-048 grade 3 or worse adverse events (%), pembrolizumab alone, with chemotherapy, cetuximab regimen", 55, 85, 83),
  input("extreme-os", "EXTREME survival HR, cetuximab added to chemotherapy", 0.8),
  input("cm141-os", "CheckMate 141 two-year survival HR and 24-month survival (%)", 0.68, 16.9, 6),
  input("cm141-safety", "CheckMate 141 grade 3 or 4 treatment-related events (%) at two years", 15.3, 36.9),
  input("k040-os", "KEYNOTE-040 survival HR", 0.8),
  input("rtog-os", "RTOG 1016 survival HR and five-year survival (%), cetuximab and cisplatin", 1.45, 77.9, 84.6),
  input("escalate-os", "De-ESCALaTE two-year survival (%), cisplatin and cetuximab", 97.5, 89.4),
  input("k689-cps10", "KEYNOTE-689 event-free survival HR, CPS 10 or more", 0.66),
  input("k689-cps1", "KEYNOTE-689 event-free survival HR, CPS 1 or more", 0.7),
];
