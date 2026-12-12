import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "mcrc-input-" + id, use: "metastatic-colorectal-plan", label, values, basis: "claim", claim: "mcrc-" + id };
}

export const inputs: ModelInputInput[] = [
  input("kn-pfs", "KEYNOTE-177 restricted mean progression-free months over two years", 13.7, 10.8),
  input("kn-os", "KEYNOTE-177 five-year survival percentages by starting treatment", 54.8, 44.2),
  input("cm-first-pfs", "CheckMate 8HW first-line two-year progression-free percentages", 72, 14),
  input("cm-all-pfs", "CheckMate 8HW progression-free survival HR across lines", 0.62),
  input("left-os", "PARADIGM five-year survival percentages for left-sided primaries", 32, 21),
  input("right-os", "PARADIGM exploratory right-sided survival HR and confidence limits", 1.09, 0.79, 1.51),
  input("tribe-pfs", "TRIBE2 second progression or death HR", 0.74),
  input("breakwater-os", "BREAKWATER interim overall survival HR", 0.49),
  input("raise-os", "RAISE second-line overall survival HR", 0.844),
  input("beacon-os", "BEACON updated doublet overall survival HR", 0.61),
  input("code-pfs", "CodeBreaK 300 higher-dose progression-free survival HR", 0.49),
  input("mount-orr", "MOUNTAINEER final response percentage", 39.3),
  input("sunlight-os", "SUNLIGHT overall survival HR", 0.61),
  input("fresco-os", "FRESCO-2 overall survival HR", 0.66),
];
