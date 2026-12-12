import type { Situation } from "@/lib/reasoning/situation";

export const stage: Situation = { cancer: "nsclc", clinicalStage: ["III"] };
const unresectable: Situation = { ...stage, resectability: ["locally-advanced"] };
export const planning: Situation = { ...unresectable, nsclcCrt: ["planning-concurrent"] };
export const after: Situation = { ...unresectable, nsclcCrt: ["after-concurrent-stable", "after-sequential-stable"] };
export const concurrent: Situation = { ...after, nsclcCrt: ["after-concurrent-stable"] };
export const low: Situation = { ...concurrent, pdl1TumourCells: ["below-1"] };
export const egfr: Situation = { ...concurrent, driverAlteration: ["egfr-sensitizing"] };
export const laura: Situation = { ...after, driverAlteration: ["egfr-sensitizing"] };
export const alk: Situation = { ...after, driverAlteration: ["alk-rearranged"] };
export const five: Situation = { ...after, driverAlteration: ["no-egfr-alk"] };
export const sequential: Situation = { ...five, nsclcCrt: ["after-sequential-stable"] };
export const nice: Situation = { ...concurrent, driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49", "50-or-more"] };
