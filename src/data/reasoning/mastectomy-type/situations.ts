import type { Situation } from "@/lib/reasoning/situation";

export const breast: Situation = { cancer: "breast-cancer" };
export const local: Situation = { ...breast, clinicalStage: ["I", "II", "III"] };
export const nsm: Situation = { ...breast, mastectomyType: ["nipple-sparing"] };
export const clear: Situation = {
  ...nsm, nippleMargin: ["negative"], tumourToNippleDistance: ["up-to-1cm", "1-to-2cm", "over-2cm"],
};
export const brca: Situation = { ...breast, germlineBrca: ["pathogenic-variant"] };
export const multiple: Situation = { ...breast, breastFocality: ["multifocal-multicentric"], mastectomyType: ["breast-conserving"] };
// The schema splits at 70. Bind the actual age limits separately and flag the mismatch on each line.
export const young: Situation = { ...local, ageBand: ["under-70"] };
