import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { immunotherapyClaims } from "./claims-immunotherapy";
import { targetedClaims } from "./claims-targeted";

export const claims: ClaimInput[] = [...targetedClaims, ...immunotherapyClaims, ...absenceClaims];
