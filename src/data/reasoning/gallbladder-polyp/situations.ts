import type { Situation } from "@/lib/reasoning/situation";

// The cancer id indexes the organ at risk. A polyp on ultrasound does not establish cancer.
export const GB: Situation = { cancer: "gallbladder" };
export const SMALL: Situation = { ...GB, polypSizeBand: ["le5"] };
export const MID: Situation = { ...GB, polypSizeBand: ["6to9"] };
export const LARGE: Situation = { ...GB, polypSizeBand: ["ge10"] };
export const RISK: Situation = { ...MID, polypRiskFactors: ["one-or-more"] };
export const WATCH_MID: Situation = { ...MID, polypRiskFactors: ["none"] };
export const WATCH_SMALL: Situation = { ...SMALL, polypRiskFactors: ["one-or-more"] };
export const DISCHARGE: Situation = { ...SMALL, polypRiskFactors: ["none"] };
export const REACHED: Situation = { ...LARGE, polypGrowth: ["reached-10"] };
export const GROWTH: Situation = { ...GB, polypSizeBand: ["le5", "6to9"], polypGrowth: ["grew-2mm-in-two-years"] };
export const GONE: Situation = { ...GB, polypGrowth: ["gone"] };
export const SYMPTOMS: Situation = { ...GB, polypSymptoms: ["unexplained-biliary"] };
