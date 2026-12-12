import type { Situation } from "@/lib/reasoning/situation";

export const follicular: Situation = { cancer: "follicular-lymphoma" };
export const mantle: Situation = { cancer: "mantle-cell-lymphoma" };

export const flFirst: Situation = { ...follicular, flSetting: ["advanced-untreated-needing-treatment"] };
export const flLater: Situation = { ...follicular, flSetting: ["relapsed-after-two-or-more-lines"] };
export const flAugment: Situation = {
  ...follicular, flSetting: ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"],
  flRituximab: ["previously-treated-not-refractory"],
};
export const flAxi: Situation = {
  ...flLater, flPriorChemoimmunotherapy: ["anti-cd20-and-alkylator"], performanceStatus: ["0-1"],
};
export const flMosun: Situation = { ...flLater, performanceStatus: ["0-1"] };

// AUGMENT and the primary ZUMA-5 report published pooled indolent lymphoma estimates.
const mzl: Situation = { cancer: "marginal-zone-lymphoma" };
export const indolentAugment = [flAugment, mzl];
export const indolentAxi = [flAxi, { ...mzl, performanceStatus: ["0-1"] } satisfies Situation];

export const mclFirst: Situation = { ...mantle, mclLine: ["first-line"] };
const mclRelapse: Situation = { ...mantle, mclLine: ["relapsed-refractory"] };
export const mclTriangle: Situation = {
  ...mclFirst, mclFrontlineGroup: ["age-18-to-65-transplant-fit"], clinicalStage: ["II", "III", "IV"],
  performanceStatus: ["0-1", "2"],
};
export const mclEcho: Situation = {
  ...mclFirst, mclFrontlineGroup: ["age-65-or-older-without-planned-transplant"], performanceStatus: ["0-1", "2"],
};
export const mclShine: Situation = { ...mclEcho, performanceStatus: ["0-1"] };
export const mclSympatico: Situation = {
  ...mclRelapse, mclPriorTargeted: ["no-btk-or-bcl2-inhibitor"], performanceStatus: ["0-1", "2"],
};
// The same relapsed population before any covalent BTK inhibitor, read by the single-agent options.
export const mclBtkNaive: Situation = mclSympatico;
export const mclPostBtk: Situation = { ...mclRelapse, mclPriorTargeted: ["covalent-btk-inhibitor", "covalent-btk-and-bcl2-inhibitors"] };
export const mclBruinSafety: Situation = mclRelapse;
