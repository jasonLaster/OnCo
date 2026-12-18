import type { ClaimInput } from "@/lib/reasoning/argument";
import { cas, cep, isa, maia, per } from "./bindings";

const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const safety = { kind: "safety", outcome: { endpoint: "adverse-event" } } as const;
const mrdCr = { endpoint: "mrd-negative-complete-response" } as const;
const assigned = (result: string, applicability: Record<string, string> = {}) =>
  ({ result, direction: "supports", inference: "randomized-comparison", applicability } as const);
const rate = (result: string, overlapNote?: string) =>
  ({ result, direction: "supports", inference: "rate-description", overlapNote } as const);

export const firstLine: ClaimInput[] = [
  {
    id: "mm-perseus-pfs", ...per, kind: "effect", outcome: pfs,
    statement: "In PERSEUS, 84.3% with daratumumab added to VRd around transplant and to lenalidomide maintenance were alive without progression at 48 months versus 67.7% without daratumumab (hazard ratio 0.42, 95% CI 0.30 to 0.59).",
    evidence: [assigned("mm-perseus-pfs-hr"), rate("mm-perseus-pfs-48m", "The four-year estimate in the same randomised groups.")],
  },
  {
    id: "mm-perseus-response", ...per, kind: "rate", outcome: { endpoint: "complete-response-or-better" },
    statement: "In PERSEUS, 87.9% with daratumumab and 70.1% without it had a complete response or better.",
    evidence: [assigned("mm-perseus-cr")],
  },
  {
    id: "mm-perseus-mrd-negative", ...per, kind: "rate", outcome: { endpoint: "mrd-negativity" },
    statement: "In PERSEUS, testing found no measurable residual disease in 75.2% with daratumumab and 47.5% without it.",
    evidence: [assigned("mm-perseus-mrd")],
  },
  {
    id: "mm-perseus-harms", ...per, ...safety,
    statement: "Serious adverse events occurred in 57.0% with daratumumab and 49.3% without it in PERSEUS.",
    evidence: [rate("mm-perseus-sae")],
  },
  {
    id: "mm-cassiopeia-response", ...cas, kind: "rate", outcome: { endpoint: "stringent-complete-response" },
    statement: "In CASSIOPEIA, 100 days after transplant, 29% with daratumumab added to bortezomib, thalidomide and dexamethasone met stringent complete response criteria versus 20% without it.",
    evidence: [assigned("mm-cassiopeia-scr")],
  },
  {
    id: "mm-imroz-pfs", ...isa, kind: "effect", outcome: pfs,
    statement: "In IMROZ, 63.2% with isatuximab plus VRd and 45.2% with VRd were alive without progression at 60 months (hazard ratio 0.60, 98.5% CI 0.41 to 0.88).",
    evidence: [
      assigned("mm-imroz-pfs-hr", { immature: "This was the prespecified interim analysis, with a 98.5% confidence interval." }),
      rate("mm-imroz-pfs-60m", "Five-year estimates at the same interim analysis."),
    ],
  },
  {
    id: "mm-imroz-response", ...isa, kind: "rate", outcome: mrdCr,
    statement: "In IMROZ, 55.5% with isatuximab and 40.9% without it had a complete response with no detectable residual disease.",
    evidence: [assigned("mm-imroz-mrd-cr")],
  },
  {
    id: "mm-imroz-harms", ...isa, ...safety,
    statement: "Serious adverse events affected 70.7% with isatuximab plus VRd and 67.4% with VRd in IMROZ.",
    evidence: [rate("mm-imroz-sae")],
  },
  {
    id: "mm-maia-age", ...maia, kind: "effect", outcome: pfs,
    statement: "In MAIA for newly diagnosed myeloma in patients ineligible for transplant, progression-free survival estimates favoured adding daratumumab to lenalidomide and dexamethasone in each age group examined.",
    evidence: [{ result: "p174-maia-age", direction: "supports", inference: "randomized-subgroup" }],
  },
  {
    id: "mm-maia-pfs", ...maia, kind: "effect", outcome: pfs,
    statement: "In MAIA, adding daratumumab to lenalidomide and dexamethasone extended median progression-free survival to 61.9 months from 34.4 months (updated hazard ratio 0.55).",
    evidence: [assigned("mm-maia-pfs-updated"), rate("mm-maia-pfs-median", "Medians from the same long-term analysis."),
      rate("p174-maia-pfs-60m", "Five-year estimates from the same participants.")],
  },
  {
    id: "mm-maia-os", ...maia, kind: "effect", outcome: os,
    statement: "In the final MAIA analysis, median survival was 90.3 months with daratumumab plus Rd versus 64.1 months with Rd (hazard ratio 0.67, 95% CI 0.55 to 0.82), with 53.1% versus 39.3% alive at seven years.",
    evidence: [
      assigned("mm-maia-os-final"),
      rate("mm-maia-os-median", "Median survival in the same groups at final follow-up."),
      rate("mm-maia-os-7y", "Seven-year survival in those groups."),
    ],
  },
  {
    id: "mm-maia-harms", ...maia, ...safety,
    statement: "Grade 3 or 4 infections affected 42.6% with daratumumab plus Rd and 29.6% with Rd in MAIA.",
    evidence: [rate("mm-maia-infection")],
  },
  {
    id: "mm-cepheus-pfs", ...cep, kind: "effect", outcome: pfs,
    statement: "In CEPHEUS, adding daratumumab to VRd and continuing it with Rd reduced progression or death in the combined transplant-ineligible and transplant-deferred population (hazard ratio 0.57, 95% CI 0.41 to 0.79).",
    evidence: [assigned("mm-cepheus-pfs-hr")],
  },
  {
    id: "mm-cepheus-response", ...cep, kind: "rate", outcome: mrdCr,
    statement: "In CEPHEUS, 60.9% with daratumumab and 39.4% without it had a complete response or better with no detectable residual disease.",
    evidence: [assigned("mm-cepheus-mrd-cr")],
  },
  {
    id: "mm-cepheus-harms", ...cep, ...safety,
    statement: "Grade 3 or 4 neutropenia occurred in 44.2% with daratumumab and 29.7% without it in CEPHEUS.",
    evidence: [rate("mm-cepheus-neutropenia")],
  },
];
