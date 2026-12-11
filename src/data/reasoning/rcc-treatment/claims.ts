import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { adjuvantClaims } from "./claims-adjuvant";
import { ioTkiClaims } from "./claims-io-tki";
import { nivolumabIpilimumabClaims } from "./claims-nivolumab-ipilimumab";
import { riskClaims } from "./claims-risk";

export const claims: ClaimInput[] = [...adjuvantClaims, ...nivolumabIpilimumabClaims, ...ioTkiClaims, ...riskClaims, ...absenceClaims];
