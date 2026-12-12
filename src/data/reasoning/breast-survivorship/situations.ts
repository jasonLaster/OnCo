import type { Situation } from "@/lib/reasoning/situation";

export const early: Situation = { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"] };
const premenopausal: Situation = { ...early, menopausalStatus: ["premenopausal"] };
export const chemotherapy: Situation = { ...premenopausal, phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] };
// POEMS stopped at IIIA. The stage vocabulary cannot separate it from IIIB and IIIC.
export const poems: Situation = { ...chemotherapy, hormoneReceptor: ["negative"] };
export const endocrine: Situation = {
  ...premenopausal, phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], hormoneReceptor: ["positive"],
};
export const positive: Situation = { ...endocrine, fertilityGoal: ["future-pregnancy"] };
export const carrier: Situation = { ...early, germlineBrca: ["pathogenic-variant"] };
export const surveillance: Situation = { ...early, surveillanceContext: ["asymptomatic-curative-follow-up"] };

// The HER2-positive category alone leaves hormone receptor status unknown.
export function receptorBranches(s: Situation): Situation[] {
  const { hormoneReceptor, ...rest } = s;
  return [
    { ...rest, receptorStatus: hormoneReceptor?.[0] === "positive" ? ["hr-positive-her2-negative"] : ["triple-negative"] },
    { ...s, receptorStatus: ["her2-positive"] },
  ];
}
