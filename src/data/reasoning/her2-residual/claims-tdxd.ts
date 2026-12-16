import type { ClaimInput } from "@/lib/reasoning/argument";
import { ENHERTU_DISCONTINUATION, ENHERTU_NEOADJUVANT } from "./quotes";
import { RESIDUAL_HER2, RESIDUAL_HER2_AFTER_DUAL, RESIDUAL_HER2_NODE_POSITIVE } from "./situations";

/**
 * T-DXd after surgery against T-DM1: DESTINY-Breast05, read from its NEJM 2026 abstract (PMID 41370739) and the US
 * label. The full text refused automated reading, so no subgroup, discontinuation figure for T-DM1 or overall-survival
 * estimate from the paper is held here; the absence of a survival result is its own claim (claims-absence.ts).
 */
const NODES = "DESTINY-Breast05 enrolled residual disease that was node-positive at surgery or inoperable at diagnosis; the second group can be node-negative. The US label: 81% were ypN1-3.";
const SAME_TRIAL = "Another estimate from the same randomized patients.";

export const tdxdClaims: ClaimInput[] = [
  {
    id: "her2-tdxd-idfs-vs-tdm1",
    statement: "For residual disease with cancer in the lymph nodes at surgery, T-DXd lowered the hazard of invasive disease or death against T-DM1 (DESTINY-Breast05 hazard ratio 0.47, 95% CI 0.34 to 0.66; 3-year invasive disease-free survival 92.4% against 83.7%) after a median follow-up of about 30 months.",
    kind: "effect",
    situation: RESIDUAL_HER2_NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    evidence: [
      { result: "db05-idfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: { residualNodes: NODES } },
      { result: "db05-idfs-3y-itt", direction: "supports", inference: "randomized-comparison", applicability: { residualNodes: NODES }, overlapNote: SAME_TRIAL },
      { result: "db05-dfs-hr-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { residualNodes: NODES, endpoint: "Disease-free survival also counts noninvasive breast cancers and second primary cancers; the estimate is the same, 0.47." },
        overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "her2-tdxd-after-dual-blockade",
    statement: "After neoadjuvant dual HER2 blockade the direct comparison of T-DXd with T-DM1 is DESTINY-Breast05, in which 79% had dual blockade before surgery (hazard ratio 0.47 across the trial); OnCo has not read an estimate for the dual-blockade group alone.",
    kind: "effect",
    situation: RESIDUAL_HER2_AFTER_DUAL,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    evidence: [
      { result: "db05-idfs-hr-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { neoadjuvantHer2Therapy: "The whole trial: 21% had single and 79% dual HER2-targeted neoadjuvant therapy (US label). Randomization was stratified by it, so a stratum estimate exists in the trial report; OnCo has not read it." } },
      { quote: ENHERTU_NEOADJUVANT, direction: "supports", inference: "regulatory" },
    ],
  },
  {
    id: "her2-tdxd-toxicity",
    statement: "In DESTINY-Breast05 (residual HER2-positive early breast cancer), adjudicated drug-related interstitial lung disease was more frequent with T-DXd than with T-DM1 (9.6% versus 1.6%), two patients with it died on T-DXd, and 18% stopped T-DXd for an adverse reaction.",
    kind: "safety",
    situation: RESIDUAL_HER2,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    evidence: [
      { result: "db05-ild-adjudicated", direction: "supports", inference: "randomized-comparison" },
      { quote: ENHERTU_DISCONTINUATION, direction: "supports", inference: "regulatory" },
    ],
  },
];
