import type { ModelInputInput } from "@/lib/reasoning/argument";

const use = "metastatic-hrpos-sequencing-plan";
const estimate = (id: string, label: string, ...values: number[]): ModelInputInput => ({
  id: "mhrpos-input-" + id, use, label, values, basis: "claim", claim: "mhrpos-" + id,
});

// Each hazard ratio and its available 95% interval describe a single randomised contrast.
// The figures cannot be multiplied to predict survival along a path.
export const inputs: ModelInputInput[] = [
  estimate("ribociclib-os", "MONALEESA-2 overall survival hazard ratio", 0.76, 0.63, 0.93),
  estimate("abemaciclib-pfs", "MONARCH 3 progression-free survival hazard ratio", 0.54, 0.418, 0.698),
  estimate("abemaciclib-os", "MONARCH 3 final overall survival hazard ratio", 0.804, 0.637, 1.015),
  estimate("palbociclib-pfs", "PALOMA-2 extended follow-up progression-free survival hazard ratio", 0.563),
  estimate("palbociclib-os", "PALOMA-2 overall survival hazard ratios before and after data recovery", 0.96, 0.92),
  estimate("elacestrant-pfs", "EMERALD ESR1-mutated progression-free survival hazard ratio", 0.55, 0.39, 0.77),
  estimate("capivasertib-pfs", "CAPItello-291 pathway-altered progression-free survival hazard ratio", 0.50, 0.38, 0.65),
  estimate("alpelisib-pfs", "SOLAR-1 PIK3CA-mutated progression-free survival hazard ratio applied after CDK4/6 inhibition", 0.65, 0.50, 0.85),
  estimate("alpelisib-os", "SOLAR-1 PIK3CA-mutated overall survival hazard ratio", 0.86, 0.64, 1.15),
  estimate("switch-pfs", "postMONARCH updated progression-free survival hazard ratio", 0.78, 0.62, 0.99),
  estimate("switch-os", "postMONARCH final overall survival hazard ratio", 0.80, 0.60, 1.06),
  estimate("tdxd-low-before-chemo", "DESTINY-Breast06 HER2-low progression-free survival hazard ratio", 0.62, 0.52, 0.75),
  estimate("tdxd-ultralow-before-chemo", "DESTINY-Breast06 exploratory HER2-ultralow progression-free survival hazard ratio, US label", 0.76, 0.49, 1.17),
  estimate("tdxd-ild", "DESTINY-Breast06 lung inflammation with trastuzumab deruxtecan and chemotherapy (%)", 11.3, 0.2),
  estimate("tdxd-low-after-chemo", "DESTINY-Breast04 HR-positive primary progression-free survival hazard ratio", 0.51),
  estimate("tdxd-low-os", "DESTINY-Breast04 HR-positive updated overall survival hazard ratio", 0.69, 0.55, 0.87),
  estimate("sg-pfs", "TROPiCS-02 progression-free survival hazard ratio", 0.66, 0.53, 0.83),
  estimate("sg-os", "TROPiCS-02 final overall survival hazard ratio", 0.79, 0.65, 0.96),
  estimate("sg-neutropenia", "TROPiCS-02 severe treatment-related neutropenia with sacituzumab and chemotherapy (%)", 51, 38),
  { id: "mhrpos-input-dual", use, label: "Priority when ESR1 and PIK3CA mutations coexist", basis: "judgment",
    note: "The separate comparisons cannot rank the regimens in co-mutated disease (mhrpos-dual-translation)." },
  { id: "mhrpos-input-adc-order", use, label: "Relative benefit of either conjugate sequence", basis: "judgment",
    note: "The chemotherapy comparisons cannot quantify cross-resistance or select the first conjugate (mhrpos-adc-translation)." },
];
