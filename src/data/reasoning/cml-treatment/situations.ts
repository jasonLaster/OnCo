import type { Situation } from "@/lib/reasoning/situation";

export const chronic: Situation = { cancer: "cml-chronic-phase" };
export const first: Situation = { ...chronic, cmlSetting: ["newly-diagnosed"] };
export const secondNonT315i: Situation = {
  ...chronic, cmlSetting: ["resistant-or-intolerant-after-one"], cmlMutation: ["neither", "v299l"],
};
export const later: Situation = { ...chronic, cmlSetting: ["resistant-or-intolerant-after-multiple"] };
export const ascembl: Situation = { ...later, cmlMutation: ["neither"] };
export const previouslyTreated: Situation = {
  ...chronic, cmlSetting: ["resistant-or-intolerant-after-one", "resistant-or-intolerant-after-multiple"],
};
export const t315i: Situation = { ...previouslyTreated, cmlMutation: ["t315i"] };
export const euro: Situation = {
  ...chronic, cmlSetting: ["considering-discontinuation"], cmlTfrHistory: ["euro-ski", "euro-ski-and-stim1"], cmlMonitoring: ["available"],
};
export const stim: Situation = { ...euro, cmlTfrHistory: ["euro-ski-and-stim1"] };
