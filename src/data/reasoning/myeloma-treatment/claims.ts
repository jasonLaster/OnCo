import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { firstLine } from "./claims-first-line";
import { relapseClaims } from "./claims-relapse";
import { bcmaNaive, ineligible } from "./situations";

export const claims: ClaimInput[] = [
  ...firstLine, ...relapseClaims, ...absenceClaims,
  {
    id: "mm-quadruplet-choice", kind: "translation", situation: ineligible,
    statement: "Both quadruplets delayed progression against their respective controls, leaving their relative benefit uncertain in transplant-ineligible patients.",
    premises: ["mm-cepheus-pfs", "mm-imroz-pfs", "mm-no-quadruplet-comparison"],
    assumptions: [
      {
        id: "cepheus-in-transplant-ineligible",
        kind: "effect-homogeneity",
        statement: "Applying both estimates to one person assumes comparable fitness and applicability of the mixed CEPHEUS population, which included people who deferred transplant.",
        from: ["mm-cepheus-pfs"],
        bridges: ["myelomaTransplant"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "mm-no-quadruplet-comparison",
      },
    ],
  },
  {
    id: "mm-bcma-choice", kind: "translation", situation: bcmaNaive,
    statement: "Separate comparisons against standard therapy and uncontrolled response rates cannot rank CAR-T products and bispecific antibodies.",
    premises: ["mm-cartitude-pfs", "mm-karmma-pfs", "mm-majestec-response", "mm-magnetismm-response", "mm-no-bcma-head-to-head"],
    regimen: "choice-among-bcma-car-t-products-and-bispecific-antibodies",
    assumptions: [{
      id: "separate-studies-read-side-by-side", kind: "baseline-exchangeability",
      statement: "The CAR-T comparisons against standard therapy and the uncontrolled bispecific response rates are read side by side for one choice. A cross-trial ranking would require comparable prior therapy, resistance, follow-up and time at risk, including waiting for an infusion. The studies do not establish these conditions.",
      from: ["mm-cartitude-pfs", "mm-karmma-pfs", "mm-majestec-response", "mm-magnetismm-response"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: "mm-no-bcma-head-to-head",
    }],
  },
];
