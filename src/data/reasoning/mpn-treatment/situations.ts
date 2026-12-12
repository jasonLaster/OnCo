import type { Situation } from "@/lib/reasoning/situation";

// The myelofibrosis trials enrolled primary disease and myelofibrosis that followed polycythaemia vera or essential
// thrombocythaemia together. The corpus has one myelofibrosis record, so their populations sit on it.
export const mpn: Situation = { cancer: "myeloproliferative-neoplasms" };
export const mf: Situation = { cancer: "primary-myelofibrosis" };
export const pv: Situation = { cancer: "polycythaemia-vera" };

const anyRisk = { mfRisk: ["intermediate-1", "intermediate-2", "high"] } satisfies Partial<Situation>;
const higherRisk = { mfRisk: ["intermediate-2", "high"] } satisfies Partial<Situation>;

// COMFORT-I and COMFORT-II: intermediate-2 or high risk, no earlier JAK inhibitor. COMFORT-II also excluded anyone
// who had ever had a platelet count below 50.
export const comfort1: Situation = { ...mf, ...higherRisk, mfPriorJak: ["naive"] };
export const comfort2: Situation = { ...comfort1, mfPlatelets: ["50-to-99", "100-or-more"] };
// MANIFEST-2: intermediate-1 or higher, no earlier JAK inhibitor, platelets of at least 100.
export const manifest: Situation = { ...mf, ...anyRisk, mfPriorJak: ["naive"], mfPlatelets: ["100-or-more"] };
// The US ruxolitinib label covers intermediate or high risk and gives a starting dose down to a platelet count of 50.
export const ruxLabel: Situation = { ...mf, ...anyRisk, mfPlatelets: ["50-to-99", "100-or-more"] };
// MOMENTUM: haemoglobin below 10 and an approved JAK inhibitor before; platelets of at least 25.
export const momentum: Situation = { ...mf, ...anyRisk, mfAnaemia: ["anaemic"], mfPriorJak: ["exposed"] };
export const momelotinibLabel: Situation = { ...mf, ...anyRisk, mfAnaemia: ["anaemic"] };
// PERSIST-2: platelets of 100 or less, whether or not a JAK inhibitor had been given.
export const persist2: Situation = { ...mf, ...anyRisk, mfPlatelets: ["below-50", "50-to-99"] };
export const pacritinibLabel: Situation = { ...mf, ...anyRisk, mfPlatelets: ["below-50"] };
export const fedratinibLabel: Situation = { ...mf, ...higherRisk };
// JAKARTA: intermediate-2 or high risk, platelets of at least 50, no earlier JAK2 inhibitor.
export const jakarta: Situation = { ...comfort1, mfPlatelets: ["50-to-99", "100-or-more"] };
// JAKARTA2: after ruxolitinib; platelets below 50 excluded.
export const jakarta2: Situation = { ...mf, ...anyRisk, mfPriorJak: ["exposed"], mfPlatelets: ["50-to-99", "100-or-more"] };

export const pvHighRisk: Situation = { ...pv, pvRisk: ["high"] };
// PROUD-PV: no earlier cytoreduction, or under three years of hydroxyurea without resistance or intolerance.
export const proud: Situation = { ...pv, pvHydroxyurea: ["naive", "responding"] };
export const afterHydroxyurea: Situation = { ...pv, pvHydroxyurea: ["resistant-or-intolerant"] };
// RESPONSE and RESPONSE-2: both needed phlebotomy, and differed on whether the spleen was enlarged.
export const dependent: Situation = { ...afterHydroxyurea, pvPhlebotomy: ["dependent"] };
export const response: Situation = { ...dependent, pvSpleen: ["enlarged"] };
export const response2: Situation = { ...dependent, pvSpleen: ["not-enlarged"] };
export const verify: Situation = { ...pv, pvPhlebotomy: ["dependent"] };
