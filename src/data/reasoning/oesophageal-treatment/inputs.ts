import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "oes-input-" + id, use: "oesophageal-treatment-decision", label, values, basis: "claim", claim: "oes-" + id };
}

export const inputs: ModelInputInput[] = [
  input("cross-os", "CROSS ten-year survival with chemoradiation and surgery versus surgery alone (%)", 38, 25),
  input("cross-sq", "CROSS squamous subgroup survival hazard ratio", 0.48),
  input("cross-ad", "CROSS adenocarcinoma subgroup survival hazard ratio", 0.73),
  input("eso-os", "ESOPEC three-year survival with chemotherapy versus chemoradiation (%)", 57.4, 50.7),
  input("eso-pfs", "ESOPEC progression or death hazard ratio", 0.66),
  input("eso-ae", "ESOPEC severe events among patients starting treatment (%)", 58, 50),
  input("neo-os", "Neo-AEGIS survival hazard ratio and confidence limits", 1.03, 0.77, 1.38),
  input("adj-dfs", "Median disease-free survival with nivolumab versus placebo (months)", 22.4, 11),
  input("adj-ae", "Severe treatment-related events with nivolumab versus placebo (%)", 13, 6),
  input("key-os", "KEYNOTE-590 five-year survival across histologies (%)", 10.6, 3),
  input("key-positive-os", "Pembrolizumab survival hazard ratio in score-positive squamous cancer", 0.69),
  input("key-sq-high-os", "Pembrolizumab survival hazard ratio in high-score squamous cancer", 0.60),
  input("key-low-os", "Pembrolizumab survival hazard ratio and confidence limits in score-negative squamous cancer", 1.05, 0.59, 1.85),
  input("nc-pos", "Nivolumab plus chemotherapy survival hazard ratio with positive staining", 0.62),
  input("ni-pos", "Nivolumab plus ipilimumab survival hazard ratio with positive staining", 0.62),
  input("nc-all", "Nivolumab plus chemotherapy survival hazard ratio across all scores", 0.77),
  input("ni-all", "Nivolumab plus ipilimumab survival hazard ratio across all scores", 0.77),
  input("nc-pfs", "Nivolumab plus chemotherapy progression or death hazard ratio with positive staining", 0.67),
  input("ni-pfs", "Nivolumab plus ipilimumab progression or death hazard ratio with positive staining", 1.03),
  input("rat-os", "Tislelizumab extended follow-up survival hazard ratio", 0.70),
  input("rat-ae", "Severe treatment-related events with tislelizumab versus placebo alongside chemotherapy (%)", 67, 64.5),
];
