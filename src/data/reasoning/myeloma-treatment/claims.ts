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
    statement: "Indirect cross-trial comparison of separate standard-care trials (CARTITUDE-4, KarMMa-3, MajesTEC-3, MajesTEC-9, MagnetisMM-32 and DREAMM-8) and later-line single-arm cohorts (MajesTEC-1 and MagnetisMM-3) places BCMA-directed CAR-T products, bispecific antibodies and belantamab mafodotin side by side for treatment selection in BCMA-naive relapsed myeloma.",
    premises: [
      "mm-cartitude-pfs", "mm-cartitude-os", "mm-karmma-pfs", "mm-karmma-os",
      "mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-9-pfs", "mm-majestec-9-os", "mm-magnetismm-32-pfs",
      "mm-dreamm-8-pfs",
      "mm-majestec-response", "mm-majestec-duration", "mm-magnetismm-response", "mm-magnetismm-duration",
      "mm-no-bcma-head-to-head",
    ],
    regimen: "choice-among-bcma-car-t-bispecific-and-adc-options",
    assumptions: [{
      id: "separate-studies-read-side-by-side", kind: "baseline-exchangeability",
      statement: "Reading separate standard-care trials and later-line single-arm cohorts side by side to rank BCMA CAR-T products, bispecific antibodies and belantamab mafodotin assumes comparable prior lines, anti-CD38 and lenalidomide resistance, BCMA-naive status (unrecorded on the DREAMM-8 premise), control regimens, crossover rules, follow-up and time at risk (from randomisation versus first dose, including CAR-T manufacturing waits).",
      from: [
        "mm-cartitude-pfs", "mm-cartitude-os", "mm-karmma-pfs", "mm-karmma-os",
        "mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-9-pfs", "mm-majestec-9-os", "mm-magnetismm-32-pfs",
        "mm-dreamm-8-pfs",
        "mm-majestec-response", "mm-majestec-duration", "mm-magnetismm-response", "mm-magnetismm-duration",
      ],
      bridges: ["regimen", "priorBcma"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: "mm-no-bcma-head-to-head",
    }],
  },
];
