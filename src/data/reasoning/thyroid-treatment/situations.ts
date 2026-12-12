import type { Situation } from "@/lib/reasoning/situation";

// The differentiated thyroid cancer trials enrolled papillary and follicular disease together, so their populations
// sit on the thyroid parent with the histology written out. The decision options name the two child cancers, which is
// what keeps medullary and anaplastic disease out of them.
export const thyroid: Situation = { cancer: "thyroid" };
export const dtc: Situation = { ...thyroid, thyroidHistology: ["differentiated"] };

const totalThyroidectomy: Situation = { ...dtc, thyroidSurgery: ["total-thyroidectomy"], phase: ["adjuvant-after-primary-surgery"] };

// ESTIMABL2: pT1am or pT1b, N0 or Nx.
export const estimabl2: Situation = { ...totalThyroidectomy, dtcPathT: ["t1a-multifocal", "t1b"], dtcNodes: ["n0-or-nx"] };
// IoN: pT1, pT2, pT3 or pT3a, N0, Nx or N1a.
export const ion: Situation = { ...totalThyroidectomy, dtcPathT: ["t1a-unifocal", "t1a-multifocal", "t1b", "t2", "t3"], dtcNodes: ["n0-or-nx", "n1a"] };
// HiLo: T1 to T3, nodes possible, no distant metastasis. No nodal restriction is written.
export const hilo: Situation = { ...totalThyroidectomy, dtcPathT: ["t1a-unifocal", "t1a-multifocal", "t1b", "t2", "t3"] };

// Radioiodine-refractory, progressing. SELECT allowed one earlier VEGFR-directed treatment; DECISION allowed none.
export const refractory: Situation = { ...dtc, raiRefractory: ["refractory"], thyroidDiseaseCourse: ["progressive-or-symptomatic"] };
export const refractoryTkiNaive: Situation = { ...refractory, thyroidPriorTki: ["none"] };
export const refractoryAfterTki: Situation = { ...refractory, thyroidPriorTki: ["given"] };

export const mtc: Situation = { cancer: "medullary-thyroid-cancer" };
export const mtcProgressive: Situation = { ...mtc, thyroidDiseaseCourse: ["progressive-or-symptomatic"] };
export const retMutant: Situation = { ...mtcProgressive, mtcRetStatus: ["ret-mutant"] };
export const retMutantTkiNaive: Situation = { ...retMutant, thyroidPriorTki: ["none"] };
export const retMutantAfterTki: Situation = { ...retMutant, thyroidPriorTki: ["given"] };
