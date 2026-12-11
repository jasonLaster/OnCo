import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { adjuvantClaims } from "./claims-adjuvant";
import { metastaticClaims } from "./claims-metastatic";
import { perioperativeClaims } from "./claims-perioperative";
import { sequencingClaims } from "./claims-sequencing";

export const claims: ClaimInput[] = [...perioperativeClaims, ...adjuvantClaims, ...metastaticClaims, ...sequencingClaims, ...absenceClaims];
