import type { ModelInputInput } from "@/lib/reasoning/argument";

// Each pair lists the intervention before its comparator. Survival hazard ratios
// refer to randomisation at the particular treatment decision, not diagnosis.
function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "uro-input-" + id, use: "urothelial-treatment-plan", label, values, basis: "claim", claim: "uro-" + id };
}
export const inputs: ModelInputInput[] = [
  input("niagara-efs", "NIAGARA event-free survival HR", 0.68),
  input("niagara-os", "NIAGARA overall survival HR", 0.75),
  input("niagara-pcr", "NIAGARA complete response at surgery, planned analysis (%)", 33.8, 25.8),
  input("niagara-safety", "NIAGARA grade 3 or 4 treatment-related events (%)", 40.6, 40.9),
  input("cm274-dfs", "CheckMate 274 updated disease-free survival HR overall", 0.74),
  input("cm274-dfs-positive", "CheckMate 274 updated disease-free survival HR, tumour PD-L1 ≥1%", 0.58),
  input("cm274-os", "CheckMate 274 five-year follow-up survival HR and confidence limits", 0.83, 0.67, 1.02),
  input("cm274-safety", "CheckMate 274 grade 3 or higher treatment-related events (%)", 17.9, 7.2),
  input("ambassador-dfs", "AMBASSADOR disease-free survival HR", 0.73),
  input("ambassador-os", "AMBASSADOR interim overall survival HR", 0.98),
  input("im010-dfs", "IMvigor010 disease-free survival HR overall", 0.89),
  input("im010-os", "IMvigor010 overall survival HR, all randomised patients", 0.91),
  input("im010-dfs-positive", "IMvigor010 exploratory disease-free survival HR, baseline ctDNA detected", 0.58),
  input("im010-os-positive", "IMvigor010 exploratory updated survival HR, baseline ctDNA detected", 0.59),
  input("im011-dfs", "IMvigor011 disease-free survival HR after ctDNA detection", 0.64),
  input("im011-os", "IMvigor011 overall survival HR after ctDNA detection", 0.59),
  input("im011-safety", "IMvigor011 grade 3 or 4 events of any cause (%)", 28, 22),
  input("ev-os", "EV-302 updated overall survival HR", 0.51),
  input("ev-pfs", "EV-302 updated progression-free survival HR", 0.48),
  input("ev-orr", "EV-302 confirmed response, measurable disease (%)", 67.7, 44.4),
  input("ev-orr-eligible", "EV-302 confirmed response, cisplatin eligible (%)", 70.8, 53),
  input("ev-orr-ineligible", "EV-302 confirmed response, cisplatin ineligible (%)", 63.9, 34.9),
  input("ev-safety", "EV-302 grade 3 or higher treatment-related events (%)", 55.9, 69.5),
  input("ev-toxicity", "EV-302 any-grade rash then peripheral neuropathy (%)", 68, 15, 67, 14),
  input("cm901-os", "CheckMate 901 cisplatin substudy overall survival HR", 0.78),
  input("cm901-pfs", "CheckMate 901 cisplatin substudy progression-free survival HR", 0.72),
  input("cm901-safety", "CheckMate 901 grade 3 or higher treatment-related events (%)", 61.8, 51.7),
  input("javelin-os", "JAVELIN updated overall survival HR from maintenance randomisation", 0.76),
  input("javelin-os-positive", "JAVELIN primary overall survival HR, SP263 positive", 0.56),
  input("javelin-safety", "JAVELIN grade 3 or higher events of any cause (%)", 47.4, 25.2),
];
