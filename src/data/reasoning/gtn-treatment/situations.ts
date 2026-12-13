import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "gestational-trophoblastic";
const setting = (...gtnSetting: NonNullable<Situation["gtnSetting"]>): Situation => ({ cancer, gtnSetting });
const course = (base: Situation, ...gtnCourse: NonNullable<Situation["gtnCourse"]>): Situation => ({ ...base, gtnCourse });

// FIGO 2025 (PMC12411817): low risk requires stages I–III as well as a score below 7.
// PSTT and ETT use a separate classification and never pass through this helper.
export const lowRiskStages = ["I", "II", "III"] as const;
const lowRisk = (...settings: ("low" | "upper-low" | "adverse")[]): Situation =>
  ({ ...setting(...settings), clinicalStage: [...lowRiskStages] });
const low = lowRisk("low", "upper-low", "adverse");
const high = setting("high", "induction");
export const first = course(low, "untreated");
export const standard = course(lowRisk("low", "upper-low"), "untreated");
export const lower = course(lowRisk("low"), "untreated");
export const upper = course(lowRisk("upper-low", "adverse"), "untreated");
export const adverse = course(lowRisk("adverse"), "untreated");
export const switchAct = course(low, "switch-from-mtx");
export const switchMtx = course(low, "switch-from-act");
export const primary = course(low, "primary-mtx");
export const escalate = course(low, "escalate");
export const afterMtx = course(low, "switch-from-mtx", "primary-mtx");
export const highRisk = high;
export const combination = course(setting("high"), "untreated");
export const induction = course(setting("induction"), "untreated");
const scored = setting("low", "upper-low", "adverse", "high", "induction");
export const salvage = course(scored, "after-ema-co");
export const resistant = course(scored, "after-platinum");
// Salvage evidence spans both risk groups. Preserve the stage limit on the low-risk branch only.
export const salvageBranches = (history: Situation) => [{ ...history, ...low }, { ...history, ...high }];
export const intermediate = course(setting("pstt-local", "pstt-spread"), "untreated");
export const local = course(setting("pstt-local"), "untreated");
export const spread = course(setting("pstt-spread"), "untreated");
export const longInterval: Situation = { ...local, gtnInterval: ["long"] };
