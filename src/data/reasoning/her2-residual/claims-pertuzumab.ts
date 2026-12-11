import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_HER2_NODE_POSITIVE } from "./situations";

/**
 * Pertuzumab after surgery, insofar as it bears on residual disease. APHINITY randomized after primary surgery, to
 * pertuzumab or placebo added to "standard adjuvant chemotherapy plus 1 year of treatment with trastuzumab" (NEJM 2017
 * abstract, PMID 28581356), so none of its patients had a residual-disease class; its node-positive cohort is the
 * nearest it comes to the reader with nodes involved after neoadjuvant treatment.
 */
const PHASE = "APHINITY added pertuzumab or placebo to \"standard adjuvant chemotherapy plus 1 year of treatment with trastuzumab\" (2017 abstract): chemotherapy after the operation, not before it.";
const RESPONSE = "No residual-disease class is reported; the chemotherapy followed surgery.";
const NEOADJUVANT = "The 2017 abstract describes adjuvant chemotherapy and trastuzumab only.";
const NODES = "Nodes involved at primary surgery (pN-positive), not nodes still involved after neoadjuvant treatment (ypN-positive).";
const SUBGROUP = "Reported as the node-positive cohort; the 2024 abstract calls this update descriptive and does not say it was prespecified.";

export const pertuzumabClaims: ClaimInput[] = [
  {
    id: "her2-pertuzumab-node-positive-not-residual",
    statement: "Adding pertuzumab to trastuzumab after surgery lowered invasive events in node-positive disease (APHINITY 8-year invasive disease-free survival 86.1% against 81.2%, hazard ratio 0.72, 95% CI 0.60 to 0.87), but APHINITY randomized after primary surgery, before residual disease could be seen, and no trial has compared pertuzumab with T-DM1 after residual disease.",
    kind: "effect",
    situation: RESIDUAL_HER2_NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["pertuzumab"],
    premises: ["her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
    evidence: [
      { result: "aphinity-idfs-hr-node-positive-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: PHASE, pathologicResponse: RESPONSE, neoadjuvantHer2Therapy: NEOADJUVANT, residualNodes: NODES, subgroup: SUBGROUP } },
      { result: "aphinity-idfs-8y-node-positive-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: PHASE, pathologicResponse: RESPONSE, neoadjuvantHer2Therapy: NEOADJUVANT, residualNodes: NODES, subgroup: SUBGROUP },
        overlapNote: "The rates behind the same comparison." },
    ],
  },
];
