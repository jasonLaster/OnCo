import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { bevacizumabClaims } from "./claims-bevacizumab";
import { paolaClaims } from "./claims-paola";
import { primaClaims } from "./claims-prima";
import { soloClaims } from "./claims-solo1";
import { mutated } from "./situations";

export const claims: ClaimInput[] = [
  ...soloClaims, ...paolaClaims, ...primaClaims, ...bevacizumabClaims, ...absenceClaims,
  {
    id: "ovarian-indirect-choice", kind: "translation", situation: mutated,
    statement: "Separate placebo-controlled trials support delaying progression with either PARP inhibitor in BRCA-mutated disease but cannot rank the drugs.",
    premises: ["ovarian-solo-pfs", "ovarian-prima-pfs-brca", "ovarian-no-head-to-head"],
    assumptions: [{
      id: "trials-comparable-in-applicability", kind: "effect-homogeneity",
      statement: "Using both trials for the same person assumes comparable applicability despite PRIMA's higher-risk entry criteria and SOLO1's predominance of germline carriers.",
      from: ["ovarian-solo-pfs", "ovarian-prima-pfs-brca"],
      bridges: ["tumourBrca"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "ovarian-no-head-to-head",
    }],
  },
  {
    id: "ovarian-indirect-combination", kind: "translation", situation: mutated,
    statement: "For BRCA-mutated disease, the trials support discussing olaparib in two different treatment settings while leaving the added value of bevacizumab uncertain.",
    premises: ["ovarian-solo-pfs", "ovarian-paola-pfs-brca", "ovarian-no-add-bev-to-ola"],
    assumptions: [{
      id: "olaparib-effect-carries-across-backgrounds", kind: "effect-homogeneity",
      statement: "Transporting the olaparib effect between these trials assumes its effect carries across different chemotherapy backgrounds and different BRCA testing methods.",
      from: ["ovarian-solo-pfs", "ovarian-paola-pfs-brca"],
      bridges: ["tumourBrca"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "ovarian-no-add-bev-to-ola",
    }],
  },
];
