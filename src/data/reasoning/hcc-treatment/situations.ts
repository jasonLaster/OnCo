import type { Situation } from "@/lib/reasoning/situation";

export const hcc: Situation = { cancer: "hcc" };
const preserved: Situation = { ...hcc, childPugh: ["a"], performanceStatus: ["0-1"] };
export const first: Situation = { ...preserved, hccSetting: ["unresectable-first-line"] };
export const im150: Situation = { ...first, hccVarices: ["screened-and-managed"] };
// LEAP-002 excluded recent variceal bleeding without imposing the IMbrave150 endoscopy rule.
export const leap: Situation = { ...first, hccVarices: ["screened-and-managed", "unscreened", "untreated-high-risk"] };
export const himalaya: Situation = { ...first, hccGiBleeding: ["none-within-year"] };
export const reflect: Situation = {
  ...first, hccGiBleeding: ["over-28-days-to-six-months", "over-six-to-twelve-months", "none-within-year"],
};
export const adjuvant: Situation = { ...preserved, hccSetting: ["high-risk-after-resection", "high-risk-after-ablation"] };
// EMERALD-1 included embolisation-eligible unresectable disease without extrahepatic spread.
export const taceEligible: Situation = {
  ...hcc, hccSetting: ["tace-eligible"], childPugh: ["a", "b7"], performanceStatus: ["0-1"],
  hccGiBleeding: ["over-six-to-twelve-months", "none-within-year"],
};
