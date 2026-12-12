import type { ModelInputInput } from "@/lib/reasoning/argument";

// Hazard ratios compare the first-named group with the second in the claim. Survival refers to randomisation.
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "aml-input-" + claim, use: "aml-mds-treatment-decision", label, values, basis: "claim", claim: "aml-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("viale-a-os", "VIALE-A final overall survival HR and 24-month survival (%), venetoclax with azacitidine against placebo with azacitidine", 0.58, 37.5, 16.9),
  input("agile-os", "AGILE long-term overall survival HR, ivosidenib with azacitidine against placebo with azacitidine", 0.42),
  input("viale-c-os", "VIALE-C planned primary analysis overall survival HR, venetoclax with low-dose cytarabine against low-dose cytarabine", 0.75),
  input("ratify-os", "RATIFY overall survival HR, midostaurin against placebo with chemotherapy", 0.78),
  input("quantum-first-os", "QuANTUM-First overall survival HR, quizartinib against placebo with chemotherapy", 0.78),
  input("cpx-351-os", "CPX-351 five-year overall survival HR and 5-year survival (%), CPX-351 against 7+3", 0.70, 18, 8),
  input("paradigm-efs", "PARADIGM event-free survival HR, azacitidine with venetoclax against induction chemotherapy", 0.57),
  input("admiral-os", "ADMIRAL overall survival HR, gilteritinib against salvage chemotherapy", 0.64),
  input("quazar-os", "QUAZAR AML-001 median overall survival (months), oral azacitidine against placebo", 24.7, 14.8),
];
