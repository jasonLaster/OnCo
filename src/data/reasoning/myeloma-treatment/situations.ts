import type { Situation } from "@/lib/reasoning/situation";

export const myeloma: Situation = { cancer: "multiple-myeloma" };
const newlyDiagnosed: Situation = { ...myeloma, myelomaSetting: ["newly-diagnosed"] };
export const eligible: Situation = { ...newlyDiagnosed, myelomaTransplant: ["eligible"] };
export const perseus: Situation = { ...eligible, myelomaAge: ["18-70"] }; // NCT03710603
export const ineligible: Situation = { ...newlyDiagnosed, myelomaTransplant: ["ineligible"] };
export const imroz: Situation = { ...ineligible, myelomaAge: ["18-70", "71-79", "80"] };
// CEPHEUS Methods, PMC12003169. Transplant deferral and ineligibility were both represented.
export const cepheus: Situation = {
  ...newlyDiagnosed, myelomaTransplant: ["ineligible", "deferred"], myelomaAge: ["18-70", "71-79"],
  myelomaFrailty: ["fit-or-intermediate"], performanceStatus: ["0-1", "2"],
};

export const relapse: Situation = { ...myeloma, myelomaSetting: ["relapsed-refractory"] };
export const bcmaNaive: Situation = { ...relapse, priorBcma: ["none"] };
const triple: Situation["myelomaExposure"] = ["triple-class", "triple-class-refractory"];
// Both CAR-T trials excluded prior BCMA therapy (NCT04181827 and NCT03651128).
export const cartitude: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["one", "two", "three"], lenalidomideRefractory: ["yes"],
  myelomaExposure: ["pi-imid-only", ...triple], performanceStatus: ["0-1"],
};
export const karmma: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["two", "three", "four"], myelomaExposure: triple,
  lastRegimenRefractory: ["yes"], performanceStatus: ["0-1"],
};
// DREAMM-8 (PMID 38828951, NCT04484623).
export const dreamm8: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["one", "two", "three", "four", "five-or-more"],
  myelomaExposure: ["pi-imid-only", ...triple], performanceStatus: ["0-1", "2"],
};
const later: Situation = { ...relapse, myelomaExposure: triple, priorMyelomaLines: ["three", "four", "five-or-more"] };
export const majestec: Situation = { ...later, priorBcma: ["none"] };
// NCT04557098 cohort C does not cover another bispecific after a bispecific.
export const cohortC: Situation = { ...later, priorBcma: ["car-t", "adc", "car-t-and-adc"] };
// MagnetisMM-3 Table 1 includes two previous lines. Refractoriness was an entry criterion
// (NCT04649359), but only 96.7% met the reported baseline triple-refractory definition.
export const magnetismm: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["two", "three", "four", "five-or-more"],
  myelomaExposure: triple, performanceStatus: ["0-1", "2"],
};
// MajesTEC-3 (NCT05083169): 1-3 prior lines including a PI and lenalidomide (lenalidomide-refractory
// if only 1 prior line), ECOG 0-2, excluding anti-CD38-refractory disease and prior BCMA therapy.
export const majestec3: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["one", "two", "three"],
  myelomaExposure: ["pi-imid-only", "triple-class"], performanceStatus: ["0-1", "2"],
};
// MajesTEC-9 (NCT05572515): 1-3 prior lines including an anti-CD38 mAb and lenalidomide, ECOG 0-2, no prior BCMA.
export const majestec9: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["one", "two", "three"],
  myelomaExposure: triple, performanceStatus: ["0-1", "2"],
};
// MagnetisMM-32 (NCT06152575): 1-4 prior lines including anti-CD38 therapy and lenalidomide, ECOG 0-2, no prior BCMA.
export const magnetismm32: Situation = {
  ...bcmaNaive, priorMyelomaLines: ["one", "two", "three", "four"],
  myelomaExposure: triple, performanceStatus: ["0-1", "2"],
};
