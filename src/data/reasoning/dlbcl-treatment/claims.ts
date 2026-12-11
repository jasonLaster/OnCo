import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { bispecificClaims } from "./claims-bispecific";
import { firstLineClaims } from "./claims-first-line";
import { secondLineClaims } from "./claims-second-line";

export const claims: ClaimInput[] = [...firstLineClaims, ...secondLineClaims, ...bispecificClaims, ...absenceClaims];
