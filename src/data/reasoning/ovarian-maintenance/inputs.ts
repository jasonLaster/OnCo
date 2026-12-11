import type { ModelInputInput } from "@/lib/reasoning/argument";

// Each paired rate is experimental arm first. Hazard ratios describe the full
// follow-up, even when the same claim also supplies a landmark.
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "ovarian-input-" + claim, use: "ovarian-1l-maintenance-plan", label, values, basis: "claim", claim: "ovarian-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("solo-pfs", "SOLO1 BRCA-mutated, updated PFS HR and medians in months", 0.33, 56, 13.8),
  input("solo-os", "SOLO1 descriptive OS HR and seven-year survival (%)", 0.55, 67, 46.5),
  input("solo-safety", "SOLO1 grade 3+ events then MDS/AML (%)", 39.6, 20, 1.5, 0.8),
  input("paola-pfs", "PAOLA-1 updated PFS HR overall", 0.63),
  input("paola-os", "PAOLA-1 final OS HR overall", 0.92),
  input("paola-pfs-hrd", "PAOLA-1 updated PFS HR, HRD-positive", 0.41),
  input("paola-os-hrd", "PAOLA-1 exploratory OS HR and five-year survival (%), HRD-positive", 0.62, 65.5, 48.4),
  input("paola-pfs-brca", "PAOLA-1 updated PFS HR, tumour BRCA mutation", 0.45),
  input("paola-os-brca", "PAOLA-1 exploratory OS HR and five-year survival (%), tumour BRCA mutation", 0.60, 73.2, 53.8),
  input("paola-pfs-wt", "PAOLA-1 updated PFS HR, HRD-positive without tumour BRCA mutation", 0.47),
  input("paola-os-wt", "PAOLA-1 exploratory OS HR and five-year survival (%), HRD-positive without tumour BRCA mutation", 0.71, 54.7, 44.2),
  input("paola-pfs-negative", "PAOLA-1 updated PFS HR, HRD-negative", 1.01),
  input("paola-os-negative", "PAOLA-1 exploratory OS HR and five-year survival (%), HRD-negative", 1.19, 25.7, 32.3),
  input("paola-marrow", "PAOLA-1 MDS/AML or aplastic anaemia at final OS (%)", 1.7, 2.2),
  input("prima-pfs", "PRIMA overall PFS HR by central review then investigator update", 0.62, 0.66),
  input("prima-os", "PRIMA final OS HR and medians in months", 1.01, 46.6, 48.8),
  input("prima-pfs-hrd", "PRIMA HRD-positive PFS HR by central review then investigator update", 0.43, 0.51),
  input("prima-os-hrd", "PRIMA descriptive OS HR, HRD-positive", 0.95),
  input("prima-pfs-brca", "PRIMA updated investigator PFS HR, HRD-positive with tumour BRCA mutation", 0.43),
  input("prima-pfs-wt", "PRIMA updated investigator PFS HR, HRD-positive without tumour BRCA mutation", 0.67),
  input("prima-pfs-negative", "PRIMA updated investigator PFS HR, repair-proficient", 0.67),
  input("prima-os-negative", "PRIMA descriptive OS HR, repair-proficient", 0.93),
  input("prima-safety", "PRIMA grade 3+ treatment-emergent events then MDS/AML (%)", 73.8, 23.8, 2.3, 1.6),
  input("bev-pfs", "GOG-0218 concurrent and maintenance PFS HR and medians in months", 0.717, 14.1, 10.3),
  input("bev-os", "GOG-0218 final OS HR, then ICON7 five-year restricted means in months", 0.96, 45.5, 44.6),
  input("bev-high-risk", "ICON7 high-risk five-year restricted mean survival in months", 39.3, 34.5),
  input("bev-safety", "GOG-0218 hypertension needing treatment (%)", 22.9, 7.2),
];
