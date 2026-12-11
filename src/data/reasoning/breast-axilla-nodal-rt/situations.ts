import type { Situation } from "@/lib/reasoning/situation";

export const breast: Situation = { cancer: "breast-cancer" };
export const post: Situation = { ...breast, phase: ["post-neoadjuvant"], clinicalStage: ["I", "II", "III"] };
export const nodePositive: Situation = { ...post, clinicalStage: ["II", "III"], baselineNodalStatus: ["cN1", "cN2-3"] };
export const n1: Situation = { ...nodePositive, baselineNodalStatus: ["cN1"] };
export const clinicalResponse: Situation = { ...nodePositive, postNeoadjuvantClinicalNodes: ["ycN0"] };
export const downstaged: Situation = { ...nodePositive, postNeoadjuvantPathNodes: ["ypN0"] };
export const negativeSample: Situation = {
  ...n1, postNeoadjuvantClinicalNodes: ["ycN0"], postNeoadjuvantPathNodes: ["ypN0"],
  axillaryStagingMethod: ["slnb-3plus-dual-tracer", "targeted-axillary-dissection"],
};
export const itc: Situation = { ...post, postNeoadjuvantPathNodes: ["ypN-itc"] };
export const residual: Situation = { ...post, postNeoadjuvantPathNodes: ["ypN-micro", "ypN-macro"] };
export const residualSample: Situation = {
  ...residual, axillaryStagingMethod: ["slnb-standard", "slnb-3plus-dual-tracer", "targeted-axillary-dissection"],
};
export const advanced: Situation = { ...post, clinicalStage: ["III"], baselineNodalStatus: ["cN2-3"] };

// B-51 allowed ypN0(i+) but did not record separate outcomes. Keep the omission discussion
// narrower than the reported cohort. A complete response in the breast was not required.
export const b51: Situation = {
  ...n1, breastB51Criteria: ["meets"], breastProcedure: ["conservation", "mastectomy"],
  postNeoadjuvantPathNodes: ["ypN0", "ypN-itc"],
};
export const responder: Situation = { ...b51, postNeoadjuvantPathNodes: ["ypN0"] };
export const primary: Situation = { ...breast, phase: ["adjuvant-after-primary-surgery"] };
export const primaryN0: Situation = { ...primary, baselineNodalStatus: ["cN0"] };
export const primaryMastectomy: Situation = { ...primary, breastProcedure: ["mastectomy"] };
export const supremo: Situation = { ...primaryMastectomy, breastSupremoRisk: ["intermediate"] };
