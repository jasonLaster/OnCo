import batch from "../paper-results-fulltext-pool625-clinical-2026-12-20.json";
import { definePool, descriptiveAnalysis } from "./ingestion-pool";

// PARITY pooled primary bone tumours, soft tissue sarcoma and bone metastases.
// CameL-sq compares measured marker groups within an arm, not treatment strategies.
export const pool625 = definePool({
  pool: 625,
  results: batch,
  additions: {
    "metastatic-hrpos": {
      cohorts: [{ id: "p625-m7-os", trial: "monaleesa-7", n: 672, description: "MONALEESA-7 randomised population" }],
      bindings: [], claims: [], defeaters: [],
    },
    "urothelial-treatment": {
      cohorts: [
        { id: "p625-jp", trial: "javelin-bladder-100", n: 73, description: "JAVELIN Bladder 100 participants enrolled in Japan" },
        { id: "p625-jp-pos", containedIn: "p625-jp", n: 42, description: "Japanese participants with PD-L1-positive tumours" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    breast: {
      slice: "metastatic-hrpos",
      population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"] },
      intervention: ["ribociclib"], comparator: [], comparatorKind: "placebo",
      regimen: "Both groups received goserelin and either tamoxifen or a non-steroidal aromatase inhibitor.",
    },
    japan: {
      slice: "urothelial-treatment",
      population: { cancer: "urothelial", phase: ["metastatic-maintenance"], platinumResponse: ["complete-or-partial", "stable"] },
      intervention: ["avelumab"], comparator: [], comparatorKind: "observation",
      regimen: "Both groups received best supportive care after first-line platinum chemotherapy.",
    },
  },
  limits: {
    extended: "This extended analysis was exploratory. Some patients crossed over to ribociclib after the planned survival analysis.",
    japan: "This small subgroup sits within the full trial. The confidence interval crosses no effect. More patients in the control group later received a checkpoint inhibitor.",
    safety: "This small subgroup sits within the full trial. These counts include events regardless of their cause.",
  },
  readings: [
    ["34965945-os-hr", "breast", "overall-survival", "extended", "In MONALEESA-7, premenopausal and perimenopausal women with advanced hormone receptor-positive, HER2-negative breast cancer received ribociclib or placebo with endocrine therapy. The hazard ratio for death was 0.76 (95% CI 0.61 to 0.96)."],
    ["34973108-os-hr", "japan", "overall-survival", "japan", "In Tomita’s Japanese subgroup of the JAVELIN Bladder trial, people with advanced urothelial cancer controlled by platinum chemotherapy received maintenance avelumab plus supportive care or supportive care alone. The hazard ratio for death was 0.81 (95% CI 0.41 to 1.58)."],
    ["34973108-pfs-hr", "japan", "progression-free-survival", "japan", "In Tomita’s Japanese subgroup of the JAVELIN Bladder trial, the hazard ratio for progression or death with maintenance avelumab plus supportive care versus supportive care alone was 0.63 (95% CI 0.36 to 1.11) in advanced urothelial cancer controlled by platinum chemotherapy."],
    ["34973108-t5-4", "japan", "adverse-event", "safety", "In Tomita’s Japanese subgroup of the JAVELIN Bladder trial after platinum chemotherapy for advanced urothelial cancer, grade 3 or higher adverse events occurred in 18 of 36 people on maintenance avelumab plus supportive care and 3 of 37 on supportive care alone."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
  },
});
