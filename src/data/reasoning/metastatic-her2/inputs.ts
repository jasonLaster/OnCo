import type { ModelInputInput } from "@/lib/reasoning/argument";

const use = "metastatic-her2-sequencing-plan";
function measured(id: string, label: string, values: number[]): ModelInputInput {
  return { id, use, label, values, basis: "claim", claim: id };
}

export const inputs: ModelInputInput[] = [
  measured("mher2-thp-pfs", "CLEOPATRA progression or death, hazard ratio and 95% CI", [0.62, 0.51, 0.75]),
  measured("mher2-thp-os", "CLEOPATRA eight-year survival with pertuzumab and placebo (%)", [37, 23]),
  measured("mher2-db09-pfs", "T-DXd plus pertuzumab versus taxane combination, interim PFS hazard ratio and 95% CI", [0.56, 0.44, 0.71]),
  measured("mher2-db09-ild", "Drug-related lung inflammation with T-DXd plus pertuzumab and taxane combination (%)", [12.1, 1]),
  measured("mher2-db03-pfs", "T-DXd versus T-DM1, central review PFS hazard ratio and 95% CI", [0.33, 0.26, 0.43]),
  measured("mher2-db03-os", "T-DXd versus T-DM1, updated survival hazard ratio and 95% CI", [0.73, 0.56, 0.94]),
  measured("mher2-db03-ild", "Adjudicated drug-related lung inflammation with T-DXd and T-DM1 (%)", [16.7, 3.4]),
  measured("mher2-climb-pfs", "HER2CLIMB full trial investigator PFS hazard ratio and 95% CI", [0.57, 0.47, 0.70]),
  measured("mher2-climb-os", "HER2CLIMB final survival hazard ratio and 95% CI", [0.73, 0.59, 0.90]),
  measured("mher2-active-cns", "Active lesions, tucatinib versus placebo CNS PFS hazard ratio and 95% CI", [0.34, 0.22, 0.54]),
  measured("mher2-active-os", "Active lesions, tucatinib versus placebo survival hazard ratio and 95% CI", [0.52, 0.36, 0.77]),
  measured("mher2-stable-cns", "Stable lesions, tucatinib versus placebo CNS PFS hazard ratio and 95% CI", [0.41, 0.20, 0.85]),
  measured("mher2-stable-os", "Stable lesions, tucatinib versus placebo survival hazard ratio and 95% CI", [0.70, 0.42, 1.16]),
  measured("mher2-untreated-cns", "Untreated lesions, median CNS PFS with tucatinib and placebo (months)", [9.6, 3.1]),
  measured("mher2-untreated-os", "Untreated lesions, median survival with tucatinib and placebo (months)", [19.7, 13.4]),
  measured("mher2-db12-brain", "All brain metastases on T-DXd, overall and CNS PFS at 12 months (%)", [61.6, 58.9]),
  measured("mher2-db12-active", "Active lesions on T-DXd, overall and CNS PFS at 12 months (%)", [59.6, 60.1]),
  measured("mher2-db12-stable", "Stable lesions on T-DXd, overall and CNS PFS at 12 months (%)", [62.9, 57.8]),
  measured("mher2-db12-ild", "Brain metastases on T-DXd, investigator-reported lung inflammation and fatal events (%)", [16, 2.3]),
  measured("mher2-post-tdxd", "Prior T-DXd exposure, French cohort median PFS on the triplet (months)", [4.7]),
  { id: "mher2-active-comparison", use, label: "Relative effect of T-DXd versus the tucatinib triplet in active brain metastases",
    basis: "unsourced", note: "No head-to-head estimate found. The single-arm T-DXd rates cannot supply a comparative effect." },
  { id: "mher2-next-line-effect", use, label: "Comparative survival effect of the triplet after progression on T-DXd",
    basis: "unsourced", note: "The cohort includes discontinuations for toxicity and has no comparator. The randomized HER2CLIMB estimate cannot fill this gap." },
];
