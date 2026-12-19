import type { ModelInputInput } from "@/lib/reasoning/argument";

// Treatment first, then control, for paired percentages.
function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "gge-input-" + id, use: "gastric-gej-treatment-plan", label, values, basis: "claim", claim: "gge-" + id };
}

export const inputs: ModelInputInput[] = [
  input("flot-os", "FLOT versus ECF or ECX survival HR", 0.77),
  input("mh-efs", "MATTERHORN event-free survival HR", 0.71),
  input("mh-os", "MATTERHORN final overall survival HR", 0.78),
  input("mh-pcr", "MATTERHORN complete pathological response (%)", 19.2, 7.2),
  input("mh-ae", "MATTERHORN severe adverse events (%)", 71.6, 71.2),
  input("k585-pcr", "Perioperative pembrolizumab complete pathological response (%)", 12.9, 2),
  input("k585-efs", "Perioperative pembrolizumab updated event-free survival HR", 0.81),
  input("k585-os", "Perioperative pembrolizumab final survival HR and confidence limits", 0.86, 0.71, 1.06),
  input("msi-os", "MSI-high chemotherapy versus surgery alone survival HR and confidence limits", 1.50, 0.55, 4.12),
  input("neo-pcr", "NEONIPIGA pathological complete response among resected patients (%)", 58.6),
  input("inf-pcr", "INFINITY pathological complete response among evaluable patients (%)", 60),
  input("cm-os", "Nivolumab primary score population five-year follow-up survival HR", 0.71),
  input("cm-pfs", "Nivolumab primary score population five-year follow-up progression-free survival HR", 0.71),
  input("cm-one-os", "Nivolumab positive score population four-year follow-up survival HR", 0.75),
  input("cm-all-os", "Nivolumab all randomised initial survival HR", 0.80),
  input("cm-ae", "Nivolumab severe treatment-related events (%)", 60, 45),
  input("k859-os", "Pembrolizumab with chemotherapy overall survival HR", 0.78),
  input("k859-one-os", "Pembrolizumab with chemotherapy positive score survival HR", 0.74),
  input("k859-high-os", "Pembrolizumab with chemotherapy high score survival HR", 0.64),
  input("k859-ae", "Pembrolizumab and chemotherapy severe treatment-related events (%)", 58.3, 49.3),
  input("spot-pfs", "SPOTLIGHT progression-free survival HR", 0.75),
  input("spot-os", "SPOTLIGHT final survival HR", 0.784),
  input("glow-pfs", "GLOW progression-free survival HR", 0.687),
  input("glow-os", "GLOW final survival HR", 0.763),
  input("zol-os", "SPOTLIGHT and GLOW pooled final survival HR", 0.77),
  input("zol-ae", "Zolbetuximab nausea then vomiting (%)", 76, 56.2, 66.8, 34.2),
  input("toga-os", "ToGA primary survival HR", 0.74),
  input("toga-high-os", "ToGA higher expression exploratory survival HR", 0.65),
  input("k811-pfs", "Pembrolizumab added to trastuzumab global progression-free survival HR", 0.73),
  input("k811-os", "Pembrolizumab added to trastuzumab final overall survival HR", 0.80),
  input("k811-one-pfs", "Pembrolizumab added to trastuzumab positive score progression-free survival HR", 0.72),
  input("k811-one-os", "Pembrolizumab added to trastuzumab positive score survival HR", 0.79),
  input("k811-low-os", "Pembrolizumab added to trastuzumab negative score survival HR and confidence limits", 1.10, 0.72, 1.68),
  input("k811-ae", "Pembrolizumab with trastuzumab severe treatment-related events (%)", 58, 51),
];
