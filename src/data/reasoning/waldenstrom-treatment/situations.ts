import type { Situation } from "@/lib/reasoning/situation";

export const wm: Situation = { cancer: "waldenstrom" };
export const observation: Situation = { ...wm, wmSetting: ["asymptomatic-observation"] };
export const first: Situation = { ...wm, wmSetting: ["symptomatic-first-line"] };
export const symptomatic: Situation = { ...wm, wmSetting: ["symptomatic-first-line", "relapsed-before-covalent-btk", "relapsed-after-covalent-btk"] };
export const relapsed: Situation = { ...wm, wmSetting: ["relapsed-before-covalent-btk", "relapsed-after-covalent-btk"] };
export const postBtk: Situation = { ...wm, wmSetting: ["relapsed-after-covalent-btk"] };

// ASPEN excluded prior BTK inhibition. The first-line selection is a separate limitation on the comparison.
const beforeBtk: Situation = { ...wm, wmSetting: ["symptomatic-first-line", "relapsed-before-covalent-btk"] };
export const mutated: Situation = { ...beforeBtk, wmMyd88: ["l265p"] };
export const wild: Situation = { ...beforeBtk, wmMyd88: ["wild-type"] };
export const bruin: Situation = { ...postBtk, performanceStatus: ["0-1", "2"] };
export const venetoclax: Situation = { ...postBtk, wmMyd88: ["l265p"] };
