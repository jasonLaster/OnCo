import type { ModelInputInput } from "@/lib/reasoning/argument";

// Each paired value is the experimental arm first. These are inputs to a planning model, not a rule for treatment.
const USE = "dlbcl-treatment-plan";
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "dlbcl-input-" + claim, use: USE, label, values, basis: "claim", claim: "dlbcl-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("polarix-pfs", "POLARIX progression-free survival HR at 2 years then 5 years, and 5-year rates (%)", 0.73, 0.77, 64.9, 59.1),
  input("polarix-os", "POLARIX overall survival HR at 2 years then 5 years", 0.94, 0.85),
  input("polarix-abc-subgroup", "POLARIX activated B-cell subtype 5-year progression HR then death HR", 0.38, 0.49),
  input("zuma7-efs", "ZUMA-7 event-free survival HR and medians in months", 0.40, 8.3, 2.0),
  input("zuma7-os", "ZUMA-7 4-year overall survival (%) and HR", 54.6, 46.0, 0.73),
  input("transform-efs", "TRANSFORM 3-year event-free survival HR and medians in months", 0.375, 29.5, 2.4),
  input("transform-os", "TRANSFORM overall survival HR, then crossover-adjusted HR", 0.757, 0.566),
  input("belinda-efs", "BELINDA event-free survival HR and median in months", 1.07, 3.0),
  input("starglo-os", "STARGLO overall survival HR at 3 years, medians in months, 3-year survival (%)", 0.60, 25.5, 12.5, 47.1, 27.4),
  input("starglo-progression-response", "STARGLO 3-year progression-free survival HR, then complete response (%)", 0.41, 58.5, 25.3),
  input("glofitamab-single-arm", "Glofitamab single-arm complete response and 12-month progression-free survival (%)", 39, 37),
  input("epcoritamab-single-arm", "Epcoritamab single-arm response and complete response (%)", 63.1, 38.9),
  input("bispecific-after-car-t", "Bispecific complete response after CAR T-cell therapy, epcoritamab then glofitamab (%)", 34.4, 35),
  {
    id: "dlbcl-input-car-t-versus-bispecific",
    use: USE,
    label: "Relative benefit of CAR T-cell therapy against a bispecific antibody in the same patients",
    values: [],
    basis: "unsourced",
    note: "No randomized or matched comparison exists; the absence claim dlbcl-no-car-t-vs-bispecific-randomized records the search. A planning model must leave this open or state its own assumption.",
  },
];
