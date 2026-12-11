import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "axrt-input-" + id, use: "breast-axilla-nodal-rt-decision", label, values, basis: "claim", claim: "axrt-" + id };
}

export const inputs: ModelInputInput[] = [
  input("z1071", "Z1071 false negatives (%)", 12.6),
  input("sentina", "SENTINA arm C false negatives (%)", 14.2),
  input("tad", "Targeted dissection false negatives (%)", 2),
  input("clip", "Clipped node added to sentinel assessment, false negatives (%)", 1.4),
  input("barrio", "Axillary events and median follow-up in months", 1, 40),
  input("oma", "OMA five-year axillary recurrence (%)", 1),
  input("icaro", "ICARO three-year axillary recurrence across both strategies (%)", 2),
  input("b51", "B-51 primary hazard ratio and confidence limits", 0.88, 0.6, 1.28),
  input("b51-tnbc", "B-51 exploratory triple-negative hazard ratio and confidence limits", 2.3, 1, 5.25),
  input("rapchem", "Registry five-year locoregional recurrence (%)", 2.2),
  input("supremo", "Ten-year survival with and without chest-wall irradiation (%)", 81.4, 81.9),
  input("supremo-local", "Chest-wall recurrence with and without irradiation (%)", 1.1, 2.5),
  input("pmrt", "Older postmastectomy trials, breast cancer mortality rate ratio", 0.8),
  input("nodes", "Newer regional trials, breast cancer mortality rate ratio", 0.87),
];
