import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { capecitabineClaims } from "./claims-capecitabine";
import { perioperativeClaims } from "./claims-perioperative";
import { olaparibClaims } from "./claims-olaparib";
import { pembrolizumabClaims } from "./claims-pembrolizumab";
import { prognosisClaims } from "./claims-prognosis";
import { timingClaims } from "./claims-timing";

export const claims: ClaimInput[] = [...absenceClaims, ...capecitabineClaims, ...olaparibClaims, ...pembrolizumabClaims, ...prognosisClaims, ...timingClaims, ...perioperativeClaims];
