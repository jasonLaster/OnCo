import type { ClaimInput } from "@/lib/reasoning/argument";
import { durationClaims } from "./claims-duration";
import { mmrAndIoClaims } from "./claims-mmr-and-io";
import { oxaliplatinClaims } from "./claims-oxaliplatin";
import { practiceAndAbsenceClaims } from "./claims-practice-and-absence";
import { stage2AndCtdnaClaims } from "./claims-stage2-and-ctdna";

export const claims: ClaimInput[] = [
  ...durationClaims,
  ...oxaliplatinClaims,
  ...mmrAndIoClaims,
  ...stage2AndCtdnaClaims,
  ...practiceAndAbsenceClaims,
];
