import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { RESIDUAL_AFTER_IO, RESIDUAL_AFTER_IO_BRCA } from "../tnbc-residual/situations";
import { BREAST_RT, CONVENTIONAL, INTEGRATED, NODAL, OMIT, PEMBRO, PMRT, POSTOP, RECONSTRUCTION, WBI } from "./situations";

const heart = { claim: "brt-heart", summary: "Review the planned heart dose and baseline coronary risk." };
const moderate = ["moderate-hypofractionated-15f"] as const;

export const decisions: DecisionModelInput[] = [{
  id: "breast-radiotherapy-decision", title: "Radiotherapy after breast surgery", situation: POSTOP,
  options: [
    {
      id: "wbi-5f", label: "Discuss 26 Gy in five whole-breast treatments without nodal irradiation",
      appliesTo: { ...WBI, breastRtSchedule: ["ultra-hypofractionated-5f"] },
      intervention: [{ kind: "radiotherapy", id: "whole-breast-irradiation", qualifier: "26 Gy in five fractions" }],
      argumentsFor: [{ claim: "brt-fast-10y", summary: "Ten-year follow-up supports the one-week course." }],
      argumentsAgainst: [{ claim: "brt-fast-late", summary: "Late tissue effects differed between the two five-treatment doses." }, heart],
      conflictsWith: ["wbi-15f", "omit-rt", "boost", "integrated-boost"],
    },
    {
      id: "wbi-15f", label: "Discuss 40 Gy in 15 whole-breast treatments",
      appliesTo: { ...WBI, breastRtSchedule: [...moderate] },
      intervention: [{ kind: "radiotherapy", id: "whole-breast-irradiation", qualifier: "40 Gy in 15 fractions" }],
      argumentsFor: [{ claim: "brt-start", summary: "START-B found similar local and regional control to the longer course." }],
      argumentsAgainst: [heart], conflictsWith: ["wbi-5f", "omit-rt"],
    },
    {
      id: "nodal-15f", label: "Discuss 40 Gy in 15 treatments including regional nodes",
      intervention: [{ kind: "radiotherapy", id: "regional-nodal-irradiation" }],
      appliesTo: { ...NODAL, breastRtSchedule: [...moderate] },
      argumentsFor: [{ claim: "brt-hypog", summary: "HypoG-01 met its non-inferiority criterion for arm swelling." }],
      argumentsAgainst: [heart], conflictsWith: ["omit-rt"],
    },
    {
      id: "pmrt-15f", label: "Review the high-risk chest wall and nodal trial after mastectomy",
      intervention: [{ kind: "radiotherapy", id: "chest-wall-and-regional-nodal-irradiation" }],
      appliesTo: { ...PMRT, breastRtSchedule: [...moderate], postMastectomyRisk: ["macro-or-involved-margin", "node-negative-t3-t4-clear"] },
      argumentsFor: [{ claim: "brt-pmrt", summary: "Check for T3–4 disease or at least four positive nodes. This trial used 43.5 Gy." }],
      argumentsAgainst: [heart], conflictsWith: ["pmrt-reconstruction", "implant-15f"],
    },
    {
      id: "implant-15f", label: "Discuss 40 Gy in 15 chest wall treatments after implant reconstruction without nodal irradiation",
      intervention: [{ kind: "radiotherapy", id: "chest-wall-irradiation" }],
      appliesTo: { ...PMRT, breastReconstruction: ["implant"], breastRtSchedule: [...moderate] },
      argumentsFor: [{ claim: "bsurg-implant", summary: "NICE lists an implant as a reason to consider the three-week course." }],
      argumentsAgainst: [{ claim: "brt-fabrec", summary: "The immediate implant trial studied a different schedule of 16 treatments." }, heart],
      conflictsWith: ["pmrt-reconstruction", "pmrt-15f"],
    },
    {
      id: "pmrt-reconstruction", label: "Review the separate 16-fraction evidence after reconstruction",
      intervention: [{ kind: "radiotherapy", id: "postmastectomy-radiotherapy" }],
      appliesTo: RECONSTRUCTION,
      argumentsFor: [{ claim: "brt-charm", summary: "RT CHARM included implant and autologous reconstruction." }],
      argumentsAgainst: [heart], conflictsWith: ["pmrt-15f", "implant-15f"],
    },
    {
      id: "boost", label: "Discuss adding a tumour-bed boost after conventional whole-breast treatment",
      appliesTo: CONVENTIONAL, intervention: [{ kind: "radiotherapy", id: "tumour-bed-boost" }],
      argumentsFor: [{ claim: "brt-boost-20y", summary: "Fewer cancers returned in the treated breast." }],
      argumentsAgainst: [{ claim: "brt-fibrosis", summary: "Severe scarring was more common." },
        { claim: "brt-boost-os", summary: "The trial found no survival advantage." }],
      conflictsWith: ["omit-rt", "wbi-5f", "integrated-boost"],
    },
    {
      id: "integrated-boost", label: "If a boost is planned, discuss giving it during 15 treatments",
      appliesTo: INTEGRATED, intervention: [{ kind: "radiotherapy", id: "tumour-bed-boost", qualifier: "integrated" }],
      argumentsFor: [{ claim: "brt-import", summary: "The 48 Gy tumour-bed schedule met the local control target." },
        { claim: "brt-rtog", summary: "Concurrent delivery shortened the course in a higher-risk population." }],
      conflictsWith: ["omit-rt", "wbi-5f", "boost"],
    },
    {
      id: "omit-rt", label: "Discuss omission only after clear-margin conservation for very low-risk ER-positive disease",
      appliesTo: OMIT, uncertainties: ["brt-no-europa-recurrence-result"],
      argumentsFor: [{ claim: "bsurg-omit", summary: "Confirm all NICE criteria, including age and planned endocrine therapy." },
        { claim: "brt-prime-os", summary: "Ten-year survival was similar in PRIME II." },
        { claim: "brt-lumina", summary: "LUMINA provides a single-arm estimate only for its biomarker-selected population." }],
      argumentsAgainst: [{ claim: "brt-prime-local", summary: "More local recurrences followed omission." },
        { claim: "brt-calgb", summary: "Radiation improved local and regional control in women aged at least 70 on tamoxifen." },
        { claim: "brt-europa", summary: "When comparing single treatments, interim quality of life favoured radiation. Recurrence remains unresolved." }],
      conflictsWith: ["wbi-5f", "wbi-15f", "nodal-15f", "boost", "integrated-boost"],
    },
    {
      id: "concurrent-pembrolizumab", label: "Review pembrolizumab during postoperative radiotherapy",
      appliesTo: PEMBRO, intervention: ["pembrolizumab", BREAST_RT], uncertainties: ["brt-no-randomized-timing-pembrolizumab"],
      argumentsAgainst: [{ claim: "brt-pembro", summary: "A retrospective series found more mild dermatitis. Late safety remains uncertain." },
        { claim: "brt-pembrolizumab-timing", summary: "The comparison group received radiotherapy alone." }],
    },
    {
      id: "concurrent-capecitabine", label: "Review capecitabine timing after residual triple-negative disease",
      appliesTo: { ...RESIDUAL_AFTER_IO, concurrentSystemicRt: ["capecitabine"] }, intervention: ["capecitabine", BREAST_RT], uncertainties: ["brt-no-randomized-timing-capecitabine"],
      argumentsAgainst: [{ claim: "capecitabine-with-radiotherapy", summary: "The cohorts recorded severe skin reactions." },
        { claim: "brt-capecitabine-timing", summary: "The retrospective timing comparison cannot establish a survival benefit." }],
    },
    {
      id: "concurrent-olaparib", label: "Review the risks of overlapping olaparib and radiotherapy",
      appliesTo: { ...RESIDUAL_AFTER_IO_BRCA, concurrentSystemicRt: ["olaparib"] }, intervention: ["olaparib", BREAST_RT], uncertainties: ["brt-no-randomized-timing-olaparib"],
      argumentsAgainst: [{ claim: "olaparib-with-radiotherapy-skin", summary: "A randomized inflammatory breast cancer trial found more severe dermatitis when olaparib was added." },
        { claim: "brt-olaparib-timing", summary: "The dose-finding study cannot settle the timing question." }],
    },
  ],
}];
