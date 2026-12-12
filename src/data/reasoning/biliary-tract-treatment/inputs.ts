import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "btc-input-" + id, use: "biliary-tract-treatment-plan", label, values, basis: "claim", claim: "btc-" + id };
}

export const inputs: ModelInputInput[] = [
  input("abc02-os", "ABC-02 overall survival HR", 0.64),
  input("topaz-os", "TOPAZ-1 updated overall survival HR", 0.74),
  input("topaz-safety", "TOPAZ-1 severe events, durvalumab then placebo (%)", 74, 75),
  input("keynote-os", "KEYNOTE-966 updated overall survival HR", 0.86),
  input("keynote-safety", "KEYNOTE-966 severe treatment-related events, pembrolizumab then placebo (%)", 70, 69),
  input("abc06-os", "ABC-06 overall survival HR", 0.69),
  input("abc06-safety", "ABC-06 severe events, with then without FOLFOX (%)", 69, 52),
  input("claridhy-pfs", "ClarIDHy progression-free survival HR", 0.37),
  input("claridhy-os", "ClarIDHy intention-to-treat survival HR and confidence limits", 0.79, 0.56, 1.12),
  input("fight-orr", "FIGHT-202 final response in cohort A (%)", 37),
  input("herizon-high-orr", "HERIZON-BTC-01 response with strong staining (%)", 51.6),
];
