import type { Situation } from "@/lib/reasoning/situation";

export const ptcl = "peripheral-t-cell-lymphoma";
const ctcl = "cutaneous-t-cell-lymphoma";
const mf = "mycosis-fungoides";
const ss = "sezary-syndrome";
const skinAlcl = "primary-cutaneous-anaplastic-large-cell-lymphoma";

// Systemic nodal disease. The navigation parent also contains CTCL and NK/T disease (see excludesSubtype).
const adult: Situation["tclAge"] = ["18-60", "61-67", "68-80", "over-80"];
const untreated: Situation = { cancer: ptcl, tclAge: adult, tclSetting: ["untreated-ptcl"] };
const nonAlkPositive: Situation["tclHistology"] = ["ptcl-nos", "tfh", "alk-negative-alcl"];
// The NICE first-line CHOP option remains available outside the CD30-positive trial.
export const cd30Negative: Situation = { ...untreated, tclCd30: ["negative"] };
export const echelon: Situation = { ...untreated, tclCd30: ["positive"], performanceStatus: ["0-1", "2"] };
export const ro: Situation = { ...untreated, tclHistology: nonAlkPositive, tclAge: ["18-60", "61-67", "68-80"] };
export const act: Situation = { ...ro, tclAge: ["61-67", "68-80"], performanceStatus: ["0-1", "2"] };
export const nlg: Situation = { ...ro, tclAge: ["18-60", "61-67"], tclTransplant: ["eligible"] };
export const aatt: Situation = {
  cancer: ptcl, tclSetting: ["first-consolidation"], tclHistology: nonAlkPositive, tclAge: ["18-60"], tclTransplant: ["eligible"],
};
export const relapse: Situation = { cancer: ptcl, tclAge: adult, tclSetting: ["relapsed-refractory-ptcl"] };
export const lumiere: Situation = { ...relapse, performanceStatus: ["0-1", "2"] };
export const oracle: Situation = { ...relapse, tclHistology: ["tfh"] };

// Reports give pooled results. Restrict the actual options to the histologies studied.
// Prior radiation alone qualified only for primary cutaneous ALCL in ALCANZA.
const systemic: Situation = { cancer: ctcl, tclAge: adult, tclSetting: ["ctcl-after-one-systemic", "ctcl-after-multiple-systemic"] };
export const alcanza: Situation = {
  cancer: ctcl, tclAge: adult, tclSetting: ["ctcl-after-radiation-only", "ctcl-after-one-systemic", "ctcl-after-multiple-systemic"],
  tclCd30: ["positive"], performanceStatus: ["0-1", "2"],
};
export const alcanzaBranches: Situation[] = [
  { ...alcanza, cancer: mf, tclSetting: systemic.tclSetting }, { ...alcanza, cancer: skinAlcl },
];
export const mavoric: Situation = { ...systemic, tclSkinStage: ["ib-iva", "ivb"], performanceStatus: ["0-1"] };
export const vorinostat: Situation = {
  cancer: ctcl, tclAge: adult, tclSetting: ["ctcl-after-multiple-systemic"], tclSkinStage: ["ib-iva"], tclBexarotene: ["received", "intolerant"],
};
export const mfOrSezary = (population: Situation): Situation[] => [mf, ss].map(cancer => ({ ...population, cancer }));
