import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "mst-input-" + id, use: "mastectomy-type-decision", label, values, basis: "claim", claim: "mst-" + id };
}

export const inputs: ModelInputInput[] = [
  input("distance-local", "Matched five-year local recurrence, up to 1 cm then farther (%)", 8.1, 6.3),
  input("distance-nipple", "Matched five-year nipple or areola recurrence, up to 1 cm then farther (%)", 5.1, 2.8),
  input("explant", "Implant removal with postoperative radiation, odds ratio and confidence limits", 5.634, 1.405, 22.603),
  input("multiple", "Z11102 five-year local recurrence (%)", 3.1),
  input("opposite", "Opposite-breast cancer counts, bilateral then unilateral mastectomy", 97, 728),
  input("mortality", "Observed breast cancer deaths, bilateral, unilateral and lumpectomy groups (%)", 8.50, 9.07, 8.54),
];
