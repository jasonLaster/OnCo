import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims, translationClaims } from "./claims-absence";
import { mcrpcClaims } from "./claims-mcrpc";
import { mhspcClaims } from "./claims-mhspc";

export const claims: ClaimInput[] = [...mhspcClaims, ...mcrpcClaims, ...absenceClaims, ...translationClaims];
