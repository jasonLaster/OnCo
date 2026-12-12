import type { ClaimInput } from "@/lib/reasoning/argument";
import { keynoteAssay } from "./bindings";
import { highCps, noIo } from "./situations";

const clinicalStage = "The trial included unresectable local disease as well as metastatic disease.";
const keynote = { clinicalStage };
const tropion = { clinicalStage };

export const firstClaims: ClaimInput[] = [
  {
    id: "mtnbc-keynote-pfs", assay: keynoteAssay, kind: "effect", situation: highCps,
    statement: "At a PD-L1 combined positive score of 10 or more, adding pembrolizumab to first-line chemotherapy prolonged progression-free survival in KEYNOTE-355 (hazard ratio 0.65).",
    intervention: ["pembrolizumab"], outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "mtnbc-keynote-355-pfs", direction: "supports", inference: "randomized-subgroup",
      applicability: { ...keynote, immature: "This primary progression analysis was at the second interim look. Survival was reported separately." } }],
  },
  {
    id: "mtnbc-keynote-os", assay: keynoteAssay, kind: "effect", situation: highCps,
    statement: "In the high combined positive score group, adding pembrolizumab to chemotherapy improved overall survival in the final KEYNOTE-355 analysis (hazard ratio 0.73).",
    intervention: ["pembrolizumab"], outcome: { endpoint: "overall-survival" },
    evidence: [{ result: "mtnbc-keynote-355-os", direction: "supports", inference: "randomized-subgroup", applicability: keynote }],
  },
  {
    id: "mtnbc-ascent-04-pfs", kind: "effect", situation: highCps,
    statement: "With pembrolizumab in both arms, replacing first-line chemotherapy with sacituzumab govitecan prolonged progression-free survival in ASCENT-04 (hazard ratio 0.65).",
    intervention: ["sacituzumab-govitecan", "pembrolizumab"], comparator: ["pembrolizumab"], outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "ascent-04-pfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: {
      clinicalStage, checkpointEligibility: "Both groups had to be able to receive pembrolizumab.",
      pdl1Cps: "The shared binding omits CPS. ASCENT-04 enrolled PD-L1-positive disease with 22C3 CPS of at least 10 (NCT05382286).",
    } }],
  },
  {
    id: "mtnbc-ascent-03-pfs", kind: "effect", situation: noIo,
    statement: "When checkpoint inhibition was unsuitable, first-line sacituzumab govitecan prolonged progression-free survival versus chemotherapy in ASCENT-03 (hazard ratio 0.62).",
    intervention: ["sacituzumab-govitecan"], outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "ascent-03-pfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: {
      clinicalStage, checkpointEligibility: "The shared binding omits eligibility. This trial included both low CPS and high CPS when immunotherapy was unsuitable.",
    } }],
  },
  {
    id: "mtnbc-tropion-pfs", kind: "effect", situation: noIo,
    statement: "First-line datopotamab deruxtecan prolonged progression-free survival versus chemotherapy when immunotherapy was unsuitable (hazard ratio 0.57, 99% CI 0.44 to 0.73).",
    intervention: ["datopotamab-deruxtecan"], outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "mtnbc-tropion-pfs", direction: "supports", inference: "randomized-comparison", applicability: tropion }],
  },
  {
    id: "mtnbc-tropion-os", kind: "effect", situation: noIo,
    statement: "In TROPION-Breast02, datopotamab deruxtecan improved overall survival versus chemotherapy (hazard ratio 0.79, 95.01% CI 0.64 to 0.98).",
    intervention: ["datopotamab-deruxtecan"], outcome: { endpoint: "overall-survival" },
    evidence: [{ result: "mtnbc-tropion-os", direction: "supports", inference: "randomized-comparison", applicability: tropion }],
  },
];
