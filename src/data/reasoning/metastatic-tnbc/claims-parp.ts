import type { ClaimInput } from "@/lib/reasoning/argument";
import { brca } from "./situations";

const receptorStatus = "The estimate includes hormone receptor-positive and triple-negative disease with inherited BRCA variants.";
const embraca = { receptorStatus, clinicalStage: "EMBRACA included locally advanced as well as metastatic disease." };
const imprecise = "The interval includes no difference. It cannot establish equivalence.";

export const parpClaims: ClaimInput[] = [
  {
    id: "mtnbc-olympiad-pfs", kind: "effect", situation: brca, intervention: ["olaparib"],
    statement: "In the wider HER2-negative germline BRCA population, olaparib delayed progression or death versus single-agent chemotherapy (OlympiAD hazard ratio 0.58).",
    outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "mtnbc-olympiad-pfs", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus } }],
  },
  {
    id: "mtnbc-olympiad-os", kind: "effect", situation: brca, intervention: ["olaparib"],
    statement: "OlympiAD did not establish an overall survival benefit for olaparib versus chemotherapy in the wider HER2-negative population at the planned analysis (hazard ratio 0.90) or extended follow-up (0.89).",
    outcome: { endpoint: "overall-survival" },
    evidence: [
      { result: "mtnbc-olympiad-os", direction: "supports", inference: "randomized-comparison",
        applicability: { receptorStatus, imprecise, analysis: "The extension beyond the planned survival analysis was post hoc." } },
      { result: "mtnbc-olympiad-os-planned", direction: "supports", inference: "randomized-comparison",
        overlapNote: "The planned final analysis anchors the later post hoc estimate in the same participants.",
        applicability: { receptorStatus, imprecise, superseded: "The extended report follows the same population for longer." } },
    ],
  },
  {
    id: "mtnbc-embraca-pfs", kind: "effect", situation: brca, intervention: ["talazoparib"],
    statement: "In the wider HER2-negative germline BRCA population, talazoparib delayed progression or death versus single-agent chemotherapy (EMBRACA hazard ratio 0.54).",
    outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "mtnbc-embraca-pfs", direction: "supports", inference: "randomized-comparison", applicability: embraca }],
  },
  {
    id: "mtnbc-embraca-os", kind: "effect", situation: brca, intervention: ["talazoparib"],
    statement: "Final EMBRACA follow-up did not establish an overall survival advantage for talazoparib over chemotherapy in the wider HER2-negative population (hazard ratio 0.848).",
    outcome: { endpoint: "overall-survival" },
    evidence: [{ result: "mtnbc-embraca-os", direction: "supports", inference: "randomized-comparison", applicability: { ...embraca, imprecise } }],
  },
];
