import type { Situation } from "@/lib/reasoning/situation";

// Historical trials used histology. The practice claim addresses current IDH-wildtype disease.
export const INITIAL: Situation = { cancer: "glioblastoma", gbmSetting: ["initial"] };
export const M: Situation = { ...INITIAL, mgmtMethylation: ["methylated"] };
export const U: Situation = { ...INITIAL, mgmtMethylation: ["unmethylated"] };
export const CM548: Situation = { ...INITIAL, mgmtMethylation: ["methylated", "indeterminate"] };
export const OLDER: Situation = { ...INITIAL, gbmAgeGroup: ["65-or-older"] };
export const OLDER_M: Situation = { ...OLDER, ...M };
export const OLDER_U: Situation = { ...OLDER, ...U };
export const MAINTENANCE: Situation = { cancer: "glioblastoma", gbmSetting: ["maintenance-without-progression"] };
