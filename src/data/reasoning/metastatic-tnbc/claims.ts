import { absenceClaims } from "./claims-absence";
import { firstClaims } from "./claims-first";
import { laterClaims } from "./claims-later";
import { parpClaims } from "./claims-parp";

export const claims = [...firstClaims, ...parpClaims, ...laterClaims, ...absenceClaims];
