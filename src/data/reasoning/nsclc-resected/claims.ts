import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { immunotherapyClaims } from "./claims-immunotherapy";
import { perioperativeClaims } from "./claims-perioperative";
import { practiceClaims } from "./claims-practice";
import { targetedClaims } from "./claims-targeted";

export const claims: ClaimInput[] = [...targetedClaims, ...immunotherapyClaims, ...perioperativeClaims, ...absenceClaims, ...practiceClaims];
