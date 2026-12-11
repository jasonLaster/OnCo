import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { practiceClaims } from "./claims-practice";
import { surgeryClaims } from "./claims-surgery";
import { trialClaims } from "./claims-trials";

export const claims: ClaimInput[] = [...practiceClaims, ...surgeryClaims, ...trialClaims, ...absenceClaims];
