import type { ModelInputInput } from "@/lib/reasoning/argument";

// Paired rates list the experimental arm first. Each input stays with its own cohort.
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "mm-input-" + claim, use: "myeloma-treatment-plan", label, values, basis: "claim", claim: "mm-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("perseus-pfs", "PERSEUS PFS HR and four-year PFS (%)", 0.42, 84.3, 67.7),
  input("perseus-response", "PERSEUS complete response or better (%)", 87.9, 70.1),
  input("perseus-mrd-negative", "PERSEUS MRD negativity (%)", 75.2, 47.5),
  input("perseus-harms", "PERSEUS serious adverse events (%)", 57, 49.3),
  input("cassiopeia-response", "CASSIOPEIA stringent complete response at day 100 (%)", 29, 20),
  input("imroz-pfs", "IMROZ PFS HR and five-year PFS (%)", 0.6, 63.2, 45.2),
  input("imroz-response", "IMROZ MRD-negative complete response (%)", 55.5, 40.9),
  input("imroz-harms", "IMROZ serious adverse events (%)", 70.7, 67.4),
  input("maia-pfs", "MAIA updated PFS HR and medians in months", 0.55, 61.9, 34.4),
  input("maia-os", "MAIA final OS HR, medians in months and seven-year survival (%)", 0.67, 90.3, 64.1, 53.1, 39.3),
  input("maia-harms", "MAIA grade 3 or 4 infections (%)", 42.6, 29.6),
  input("cepheus-pfs", "CEPHEUS mixed population PFS HR", 0.57),
  input("cepheus-response", "CEPHEUS MRD-negative complete response or better (%)", 60.9, 39.4),
  input("cepheus-harms", "CEPHEUS grade 3 or 4 neutropenia (%)", 44.2, 29.7),
  input("cartitude-pfs", "CARTITUDE-4 updated PFS HR", 0.29),
  input("cartitude-os", "CARTITUDE-4 second interim OS HR", 0.55),
  input("cartitude-harms", "CARTITUDE-4 infused patients with CRS and ICANS (%)", 76.1, 4.5),
  input("cartitude-neurology", "CARTITUDE-4 infused patients with cranial nerve palsy (%)", 9.1),
  input("karmma-pfs", "KarMMa-3 final PFS HR and medians in months", 0.49, 13.8, 4.4),
  input("karmma-os", "KarMMa-3 interim OS HR by assignment and control crossover (%)", 1.01, 56),
  input("karmma-harms", "KarMMa-3 infused patients with CRS (%)", 88),
  input("majestec-response", "MajesTEC-1 BCMA-naive response (%)", 63),
  input("majestec-duration", "MajesTEC-1 BCMA-naive median PFS in months", 11.3),
  input("majestec-harms", "MajesTEC-1 grade 3 or 4 infection and any CRS (%)", 44.8, 72.1),
  input("majestec-c-response", "MajesTEC-1 cohort C response after prior BCMA therapy (%)", 52.5),
  input("majestec-c-duration", "MajesTEC-1 cohort C median PFS in months", 4.5),
  input("majestec-c-harms", "MajesTEC-1 cohort C fatal infections (%)", 10),
  input("magnetismm-response", "MagnetisMM-3 cohort A confirmed response (%)", 61),
  input("magnetismm-duration", "MagnetisMM-3 cohort A median PFS in months", 17.2),
  input("magnetismm-survival", "MagnetisMM-3 cohort A median survival in months", 24.6),
  input("magnetismm-harms", "MagnetisMM-3 cohort A grade 3 or 4 infection and any CRS (%)", 42.3, 57.7),
];
