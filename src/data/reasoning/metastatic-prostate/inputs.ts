import type { ModelInputInput } from "@/lib/reasoning/argument";

// Paired values are experimental arm first. Hazard ratios are the latest cut each claim cites.
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "mprost-input-" + claim, use: "metastatic-prostate-sequencing-plan", label, values, basis: "claim", claim: "mprost-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("chaarted-os", "CHAARTED docetaxel overall survival HR at ten years", 0.78),
  input("chaarted-high-volume", "CHAARTED high-volume OS HR and ten-year survival (%)", 0.67, 20.9, 11.4),
  input("chaarted-low-volume", "CHAARTED low-volume OS HR, then synchronous and metachronous ten-year HRs", 1.04, 0.78, 1.72),
  input("latitude-os", "LATITUDE final OS HR and medians in months", 0.66, 53.3, 36.5),
  input("stampede-abiraterone-os", "STAMPEDE abiraterone OS HR, all and metastatic", 0.63, 0.61),
  input("enzamet-os", "ENZAMET OS HR and eight-year survival (%)", 0.73, 50, 40),
  input("arches-os", "ARCHES OS HR and five-year survival (%)", 0.70, 66, 53),
  input("titan-os", "TITAN final OS HR, unadjusted then crossover-adjusted", 0.65, 0.52),
  input("peace1-os", "PEACE-1 docetaxel population OS HR", 0.75),
  input("peace1-harms", "PEACE-1 grade 3+ events with and without abiraterone (%)", 63, 52),
  input("arasens-os", "ARASENS OS HR", 0.68),
  input("arasens-high-volume", "ARASENS high-volume OS HR", 0.69),
  input("arasens-low-volume", "ARASENS low-volume OS HR", 0.68),
  input("arasens-harms", "ARASENS grade 3-4 events (%)", 66.1, 63.5),
  input("card-rpfs", "CARD imaging-based PFS HR", 0.54),
  input("card-os", "CARD OS HR and medians in months", 0.64, 13.6, 11.0),
  input("card-harms", "CARD grade 3+ events (%)", 56.3, 52.4),
  input("profound-rpfs", "PROfound cohort A imaging-based PFS HR", 0.34),
  input("profound-os", "PROfound cohort A OS HR and medians in months", 0.69, 19.1, 14.7),
  input("vision-os", "VISION OS HR and medians in months", 0.62, 15.3, 11.3),
  input("vision-harms", "VISION grade 3+ events (%)", 52.7, 38.0),
  input("psmafore-rpfs", "PSMAfore rPFS HR, primary then updated", 0.41, 0.49),
  input("psmafore-os", "PSMAfore final OS HR, intention to treat then crossover-adjusted", 0.91, 0.59),
  input("therap-psa", "TheraP PSA50 response (%)", 66, 37),
  input("therap-os", "TheraP 36-month restricted mean survival in months", 19.1, 19.6),
  input("therap-harms", "TheraP grade 3-4 events (%)", 33, 53),
];
