import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { neratinibClaims } from "./claims-neratinib";
import { pertuzumabClaims } from "./claims-pertuzumab";
import { prognosisClaims } from "./claims-prognosis";
import { tdm1Claims } from "./claims-tdm1";
import { tdxdClaims } from "./claims-tdxd";

export const claims: ClaimInput[] = [...tdm1Claims, ...tdxdClaims, ...neratinibClaims, ...pertuzumabClaims, ...prognosisClaims, ...absenceClaims];
