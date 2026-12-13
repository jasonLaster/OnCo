import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "extragonadal-germ-cell-tumour";
export const chest = "mediastinal-germ-cell-tumour";
export const abdomen = "retroperitoneal-germ-cell-tumour";
export const all: Situation = { cancer };
export const workup: Situation = { cancer, egctCourse: ["workup"] };
export const first: Situation = { cancer, egctCourse: ["first"] };
export const seminoma: Situation = { cancer, egctHistology: ["seminoma"] };
export const mediastinal: Situation = { cancer: chest, egctHistology: ["nonseminoma"] };
const retro: Situation = { cancer: abdomen, egctHistology: ["nonseminoma"] };
export const local: Situation = { ...first, ...seminoma, cancer: abdomen, egctRisk: ["good-local"] };
// Keep each disjunct on a concrete primary site. Mixing the parent with one
// subtype makes an unknown site look settled in the browser but open on the server.
const bothSites = (situation: Situation): Situation[] => [chest, abdomen].map(cancer => ({ ...situation, cancer }));
export const good: Situation[] = [
  ...bothSites({ ...first, ...seminoma, egctRisk: ["good"] }), local,
  { ...first, ...retro, egctRisk: ["good"] },
];
export const higher: Situation[] = [
  ...bothSites({ ...first, ...seminoma, egctRisk: ["intermediate"] }),
  { ...first, ...retro, egctRisk: ["intermediate", "poor"] },
];
// A mediastinal non-seminoma is poor risk by definition, even without a reported risk group.
export const poor: Situation = { ...first, ...mediastinal };
export const bleomycin = (cases: Situation[], use: "suitable" | "avoid"): Situation[] =>
  cases.map(s => ({ ...s, egctBleomycin: [use] }));
const residual: Situation = { cancer, egctCourse: ["residual"] };
export const observe = { ...residual, ...seminoma };
export const thoracic = { ...residual, ...mediastinal };
export const nodes = { ...residual, ...retro };
export const salvage: Situation = { cancer, egctCourse: ["salvage"], egctHistology: ["seminoma", "nonseminoma"] };
export const chestSalvage = { ...salvage, ...mediastinal };
export const otherSalvage = [...bothSites({ ...salvage, ...seminoma }), { ...salvage, ...retro }];
