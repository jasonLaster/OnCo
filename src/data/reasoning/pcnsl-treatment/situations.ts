import type { Situation } from "@/lib/reasoning/situation";

export const disease: Situation = { cancer: "primary-cns-lymphoma" };
const to65: NonNullable<Situation["pcnslAge"]> = ["18-59", "60", "61-64", "65"];
const to70: Situation["pcnslAge"] = [...to65, "66-70"];
const to75: Situation["pcnslAge"] = [...to70, "71-75"];
const adult: Situation["pcnslAge"] = [...to75, "over-75"];
const fit: Situation["performanceStatus"] = ["0-1", "2"];
const first: Situation = { ...disease, pcnslSetting: ["untreated"] };
export const induction: Situation = { ...first, pcnslAge: to70, pcnslFitness: ["transplant-fit"] };
export const ielsg20: Situation = { ...first, pcnslAge: to75 };
export const older: Situation = { ...first, pcnslAge: ["60", "61-64", "65", "66-70", "71-75", "over-75"] };
export const nonTransplant: Situation = { ...older, pcnslFitness: ["methotrexate-without-transplant"] };
export const marta: Situation = {
  ...first, pcnslAge: ["65", "66-70", "71-75", "over-75"], pcnslFitness: ["transplant-fit"], performanceStatus: fit,
};
export const relapse: Situation = { ...disease, pcnslSetting: ["relapsed-refractory"], pcnslAge: adult };

// The protocol adds a performance restriction at age 66. Do not infer fitness from age.
export function intensive(s: Situation): Situation[] {
  return [{ ...s, pcnslAge: to65 }, { ...s, pcnslAge: ["66-70"], performanceStatus: fit }];
}

const consolidation: Situation = { ...disease, pcnslSetting: ["consolidation"], pcnslAge: adult };
const transplant: Situation = { ...consolidation, pcnslFitness: ["transplant-fit"] };
export const ielsg32: Situation = {
  ...transplant, pcnslAge: to70, pcnslInduction: ["matrix", "mtx-ara-c", "r-mtx-ara-c"], pcnslResponse: ["partial-or-complete", "stable"],
};
export const ielsg43: Situation = { ...ielsg32, pcnslInduction: ["matrix"], pcnslResponse: ["partial-or-complete"] };
export const precis: Situation = { ...transplant, pcnslAge: ["18-59", "60"], pcnslInduction: ["r-mbvp-r-ara-c"] };
export const alliance: Situation = { ...transplant, pcnslAge: to75, pcnslInduction: ["mtr-ara-c"] };
export const rtog: Situation = { ...consolidation, pcnslInduction: ["r-mpv"] };
export const german: Situation = { ...consolidation, pcnslInduction: ["mtx-with-or-without-ifosfamide"] };

// These trials assigned strategies up front. The board discusses the consolidation component after response.
export const responding = (s: Situation): Situation => ({ ...s, pcnslResponse: ["partial-or-complete"] });

// Avoid showing transplant twice after a MATRix response. Only that branch has the phase 3 comparison.
export const otherConsolidation = [
  ...intensive({ ...ielsg32, pcnslInduction: ["mtx-ara-c", "r-mtx-ara-c"] }),
  ...intensive({ ...ielsg32, pcnslInduction: ["matrix"], pcnslResponse: ["stable"] }),
];
