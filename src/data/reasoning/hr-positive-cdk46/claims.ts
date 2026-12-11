import type { ClaimInput } from "@/lib/reasoning/argument";
import { abemaciclibClaims } from "./claims-abemaciclib";
import { absenceClaims } from "./claims-absence";
import { classClaims } from "./claims-class";
import { palbociclibClaims } from "./claims-palbociclib";
import { prognosisClaims } from "./claims-prognosis";
import { ribociclibClaims } from "./claims-ribociclib";

export const claims: ClaimInput[] = [...abemaciclibClaims, ...ribociclibClaims, ...palbociclibClaims, ...classClaims, ...prognosisClaims, ...absenceClaims];
