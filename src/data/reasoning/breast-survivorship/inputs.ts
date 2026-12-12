import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "bsurv-input-" + claim, use: "breast-survivorship-decision", label, values, basis: "claim", claim: "bsurv-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("ovarian-protection", "POEMS two-year ovarian failure (%) with and without goserelin, complete assessments", 8, 22),
  input("poems-toxicity", "POEMS grade 2 or higher toxic effects (%) with and without goserelin", 48, 24),
  input("poems-pregnancy", "POEMS five-year pregnancy incidence (%) with and without goserelin", 23.1, 12.2),
  input("poems-dfs", "POEMS five-year disease-free survival (%) with and without goserelin", 88.1, 78.6),
  input("poems-os", "POEMS five-year overall survival (%) with and without goserelin", 91.7, 83.1),
  input("pooled-ovarian", "Pooled adjusted odds ratio for premature ovarian insufficiency", 0.38),
  input("pooled-pregnancy", "Pooled incidence rate ratio for pregnancy", 1.83),
  input("positive-protocol", "POSITIVE maximum age in years, prior endocrine months and maximum pause in years", 42, 18, 30, 2),
  input("positive-events", "Five-year breast cancer events (%) in POSITIVE and matched external controls", 12.3, 13.2),
  input("positive-birth", "POSITIVE participants followed for reproductive outcomes with a live birth (%)", 69),
  input("brca-pregnancy", "Adjusted disease-free survival hazard ratio associated with subsequent pregnancy", 0.99),
  input("soft-dfs", "SOFT twelve-year disease-free survival (%) with tamoxifen plus suppression and tamoxifen alone", 76.1, 71.9),
  input("combined-toxicity", "Targeted grade 3 or higher adverse events (%) with exemestane or tamoxifen, both with suppression", 32.3, 31),
  input("combined-dfs", "Disease-free survival hazard ratio for exemestane versus tamoxifen with suppression", 0.79),
  input("italian", "Ten-year mortality risk ratio for intensive versus clinical follow-up", 1.05),
  input("pooled-survival", "Overall survival hazard ratio and confidence limits for clinical versus intensive follow-up", 0.98, 0.84, 1.15),
];
