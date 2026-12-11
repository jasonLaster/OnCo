import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { observationalClaims } from "./claims-observational";
import { practiceClaims } from "./claims-practice";
import { GB } from "./situations";

export const claims: ClaimInput[] = [
  ...practiceClaims, ...observationalClaims, ...absenceClaims,
  {
    id: "gbpolyp-scope", kind: "translation", situation: GB,
    statement: "The tool describes the joint European recommendations and cannot establish that they remain current in every setting.",
    premises: ["gbpolyp-revision", "gbpolyp-update-search"],
    assumption: "The published version remains useful as a description of this pathway while newer guidance and local policy are checked.",
  },
];
