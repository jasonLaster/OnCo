import type { ModelInputInput } from "@/lib/reasoning/argument";

const use = "metastatic-nsclc-1l-plan";
const estimate = (claim: string, label: string, ...values: number[]): ModelInputInput =>
  ({ id: claim + "-estimate", use, label, values, basis: "claim", claim });

// Each row stays within its randomized comparison. No ratio between trials is a model input.
export const inputs: ModelInputInput[] = [
  estimate("mnsclc-flaura-pfs", "Osimertinib versus gefitinib or erlotinib, progression-free survival HR", 0.46),
  estimate("mnsclc-flaura-os", "FLAURA overall survival HR and medians in months", 0.80, 38.6, 31.8),
  estimate("mnsclc-flaura2-pfs", "Adding platinum and pemetrexed to osimertinib, progression-free survival HR", 0.62),
  estimate("mnsclc-flaura2-os", "FLAURA2 final overall survival HR and medians in months", 0.77, 47.5, 37.6),
  estimate("mnsclc-flaura2-harm", "FLAURA2 grade 3 or higher events (%)", 70, 34),
  estimate("mnsclc-mariposa-pfs", "Amivantamab with lazertinib versus osimertinib, progression-free survival HR", 0.70),
  estimate("mnsclc-mariposa-os", "MARIPOSA final overall survival HR and three-year rates (%)", 0.75, 60, 51),
  estimate("mnsclc-mariposa-harm", "MARIPOSA grade 3 or higher events (%)", 80, 52),
  estimate("mnsclc-alex-pfs", "Alectinib versus crizotinib, final progression-free survival HR", 0.43),
  estimate("mnsclc-alex-os", "ALEX final overall survival HR and 95% CI", 0.78, 0.56, 1.08),
  estimate("mnsclc-alex-harm", "ALEX grade 3 to 5 events (%)", 41, 50),
  estimate("mnsclc-crown-pfs", "Lorlatinib versus crizotinib, post hoc seven-year progression-free survival HR and rates (%)", 0.19, 55, 3),
  estimate("mnsclc-crown-harm", "CROWN grade 3 or 4 events (%)", 72, 56),
  estimate("mnsclc-keynote-024-pfs", "Pembrolizumab versus chemotherapy, high PD-L1, primary progression-free survival HR", 0.50),
  estimate("mnsclc-keynote-024-os", "KEYNOTE-024 overall survival HR and five-year rates (%)", 0.62, 31.9, 16.3),
  estimate("mnsclc-keynote-189-os", "KEYNOTE-189 overall survival HR and five-year rates (%)", 0.60, 19.4, 11.3),
  estimate("mnsclc-keynote-407-os", "KEYNOTE-407 overall survival HR and five-year rates (%)", 0.71, 18.4, 9.7),
  estimate("mnsclc-persee-pfs", "PERSEE progression-free survival HR and medians in months", 0.56, 16.1, 6.9),
  estimate("mnsclc-persee-os", "PERSEE overall survival HR and 95% CI", 0.77, 0.56, 1.05),
  estimate("mnsclc-persee-harm", "PERSEE grade 3 or higher treatment-related events (%)", 54, 19),
  estimate("mnsclc-checkmate-227-positive", "CheckMate 227 overall survival HR and seven-year rates (%), PD-L1 at least 1%", 0.78, 19, 10),
  estimate("mnsclc-checkmate-227-negative", "CheckMate 227 overall survival HR and seven-year rates (%), PD-L1 below 1%", 0.64, 14, 4),
  estimate("mnsclc-checkmate-9la-os", "CheckMate 9LA overall survival HR and six-year rates (%)", 0.74, 16, 10),
];
