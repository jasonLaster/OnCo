import { absenceClaims } from "./claims-absence";
import { brainClaims } from "./claims-brain";
import { systemicClaims } from "./claims-systemic";

export const claims = [...systemicClaims, ...brainClaims, ...absenceClaims];
