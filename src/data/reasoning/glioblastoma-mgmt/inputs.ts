import type { ModelInputInput } from "@/lib/reasoning/argument";

const row = (claim: string, label: string, ...values: number[]): ModelInputInput => ({
  id: `gbm-plan-${claim}`, use: "glioblastoma-1l-plan", basis: "claim", claim: `gbm-${claim}`, label, values,
});

export const inputs: ModelInputInput[] = [
  row("stupp", "Combined treatment versus radiation, five-year survival percentages and updated death hazard ratio", 9.8, 1.9, 0.60),
  row("hegi-prognosis", "Methylated versus unmethylated across treatments, death hazard ratio", 0.45),
  row("hegi-m", "Methylated, death hazard ratio with added temozolomide", 0.51),
  row("hegi-u", "Unmethylated, death hazard ratio and confidence limits with added temozolomide", 0.69, 0.47, 1.02),
  row("hegi-interaction", "Hegi treatment by MGMT interaction P value", 0.29),
  row("perry-os", "CE.6 minimum age, radiation dose in Gy, fractions and death hazard ratio", 65, 40, 15, 0.67),
  row("perry-m", "CE.6 methylated, median survival months with and without temozolomide and death hazard ratio", 13.5, 7.7, 0.53),
  row("perry-u", "CE.6 unmethylated, median survival months with and without temozolomide and death hazard ratio", 10, 7.9, 0.75),
  row("perry-interaction", "CE.6 treatment by MGMT interaction P value", 0.08),
  row("noa-os", "NOA-08 single treatments, death hazard ratio", 1.09),
  row("noa-m", "Methylated, event-free months from surgery on temozolomide versus radiation", 8.4, 4.6),
  row("noa-u", "Unmethylated, event-free months from surgery on temozolomide versus radiation", 3.3, 4.6),
  row("nordic-os", "Temozolomide versus short-course radiation, death hazard ratio", 0.82),
  row("nordic-marker", "Methylated versus unmethylated death hazard ratios on temozolomide and radiation", 0.56, 0.97),
  row("ef-os", "Median survival months from maintenance randomisation with and without fields", 20.9, 16),
  row("ef-pfs", "Median progression-free months with and without fields", 6.7, 4),
  row("ef-skin", "Daily device hours specified and percentage with mild to moderate scalp toxicity", 18, 52),
  row("ceteg-os", "CeTeG modified analysis, death hazard ratio and confidence limits", 0.60, 0.35, 1.03),
  row("ceteg-tox", "Severe adverse event percentages, combination versus standard", 59, 51),
  row("ava-pfs", "AVAglio progression or death hazard ratio", 0.64),
  row("rtog-pfs", "RTOG progression-free survival P value and threshold", 0.007, 0.004),
  row("bev-os", "Death hazard ratios in AVAglio and RTOG", 0.88, 1.13),
  row("cm498-os", "Nivolumab substitution death hazard ratio", 1.31),
  row("cm498-pfs", "Nivolumab substitution progression or death hazard ratio", 1.38),
  row("cm548-os", "Nivolumab addition death hazard ratio", 1.1),
  row("cm548-pfs", "Nivolumab addition progression or death hazard ratio", 1.1),
];
