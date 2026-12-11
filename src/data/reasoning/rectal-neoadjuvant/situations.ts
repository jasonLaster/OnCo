import type { Situation } from "@/lib/reasoning/situation";

export const RECTUM: Situation = { cancer: "colorectal", primarySite: ["rectum"] };
export const EARLY: Situation = { ...RECTUM, clinicalStage: ["I"], phase: ["neoadjuvant"] };
export const LOCAL: Situation = { ...RECTUM, clinicalStage: ["II", "III"], phase: ["neoadjuvant"] };
export const DMMR: Situation = { ...LOCAL, mismatchRepair: ["deficient"] };

// The trial flags require clinical review. Stage alone cannot establish eligibility.
// RAPIDO required at least one of cT4, EMVI, cN2, involved mesorectal fascia or enlarged lateral nodes on MRI.
export const RAPIDO: Situation = { ...LOCAL, rectalRapidoRisk: ["high-on-mri"], performanceStatus: ["0-1"], treatmentFitness: ["fit"] };
// PRODIGE 23 required cT3 at risk of local recurrence or cT4 M0 below the peritoneal reflection.
// Verify age eligibility against the protocol. The original abstract says 18-75, the update says under 75.
export const PRODIGE: Situation = { ...LOCAL, rectalProdige23: ["eligible"], performanceStatus: ["0-1"] };
// PROSPECT required cT2 N+ or cT3, sphincter-sparing candidates, excluded tumour within 3 mm of the
// radial margin and four or more pelvic nodes larger than 10 mm in short axis.
export const PROSPECT: Situation = { ...LOCAL, rectalProspect: ["eligible"], performanceStatus: ["0-1", "2"] };

// OPRA offered observation after either response. NICE 1.3.7 addresses a complete response only.
export const OPRA_WW: Situation = { ...LOCAL, phase: ["post-neoadjuvant"], rectalResponse: ["complete", "near-complete"] };
export const COMPLETE: Situation = { ...OPRA_WW, rectalResponse: ["complete"] };

// Stage here is measured at resection. Never infer it from clinicalStage before treatment.
export const ADJUVANT: Situation = {
  ...RECTUM, phase: ["adjuvant-after-primary-surgery"], rectalStageIIIPreop: ["none", "short-course-rt-alone"],
};
export const AFTER_CRT: Situation = { ...RECTUM, phase: ["post-neoadjuvant"], rectalStageIIIPreop: ["long-course-crt"] };
