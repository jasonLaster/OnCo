import { absenceClaims } from "./claims-absence";
import { adcClaims } from "./claims-adc";
import { firstClaims } from "./claims-first";
import { laterClaims } from "./claims-later";

export const claims = [...firstClaims, ...laterClaims, ...adcClaims, ...absenceClaims];
