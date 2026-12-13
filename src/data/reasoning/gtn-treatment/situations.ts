import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "gestational-trophoblastic";
const setting = (...gtnSetting: NonNullable<Situation["gtnSetting"]>): Situation => ({ cancer, gtnSetting });
const course = (base: Situation, ...gtnCourse: NonNullable<Situation["gtnCourse"]>): Situation => ({ ...base, gtnCourse });

const low = setting("low", "upper-low", "adverse");
const high = setting("high", "induction");
export const first = course(low, "untreated");
export const standard = course(setting("low", "upper-low"), "untreated");
export const lower = course(setting("low"), "untreated");
export const upper = course(setting("upper-low", "adverse"), "untreated");
export const adverse = course(setting("adverse"), "untreated");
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
export const intermediate = course(setting("pstt-local", "pstt-spread"), "untreated");
export const local = course(setting("pstt-local"), "untreated");
export const spread = course(setting("pstt-spread"), "untreated");
export const longInterval: Situation = { ...local, gtnInterval: ["long"] };
