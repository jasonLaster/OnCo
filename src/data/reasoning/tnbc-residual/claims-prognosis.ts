import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_IO, RESIDUAL_WITHOUT_IO } from "./situations";

/**
 * What the residual tumour says about the outlook. Hazard ratios from different models are not mutually adjusted: the
 * Lee LVI hazard ratio is adjusted for RCB class, the Yau and Symmans RCB hazard ratios count complete responses as
 * RCB 0, and the Stecklein ctDNA hazard ratio is adjusted for RCB class within RCB-II and RCB-III. A planner that
 * multiplies one by another counts the same information twice. Each claim keeps its estimates inside one model.
 */
const INCLUDES_PCR = "The model counts complete responses as RCB 0, so part of the gradient is pCR against residual disease, not within residual disease.";
const NOT_PRESPECIFIED = "Response class is an outcome of neoadjuvant treatment; the comparison is prognostic, not randomized.";
// A sentence of a trial's abstract that no result holds, quoted whole as the aid for triple-negative disease after
// chemotherapy quotes it (read on PubMed on 12 December 2026). It carries no estimate of its own and does not change
// how the claim is graded.
const abstract = (label: string, pmid: string, text: string, inference: "randomized-comparison" | "prognostic-association" = "randomized-comparison") => ({
  quote: { label: `${label}, abstract`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference,
});

export const prognosisClaims: ClaimInput[] = [
  {
    id: "rcb-separates-outcome-without-io",
    statement: "Before immunotherapy, residual cancer burden separated triple-negative outcomes: 10-year relapse-free survival was 81% for RCB-I, 55% for RCB-II and 23% for RCB-III in the Symmans series, and each unit of RCB index carried an event-free survival hazard ratio of 1.93 (95% CI 1.74 to 2.13) in Yau's pooled analysis.",
    kind: "prognosis",
    situation: RESIDUAL_WITHOUT_IO,
    evidence: [
      { result: "symmans-rfs-10y-by-rcb-class-tnbc", direction: "supports", inference: "prognostic-association",
        applicability: { phase: "Followed from diagnosis, before neoadjuvant T/FAC.", pathologicResponse: "Rates are given by class; the claim's classes are three of the five.", clinicalStage: "Not restricted in the result." } },
      { result: "yau-efs-hr-per-rcb-unit-tnbc-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { phase: "Clock from the start of neoadjuvant treatment.", pathologicResponse: INCLUDES_PCR, clinicalStage: "Not restricted in the result.",
          neoadjuvantImmunotherapy: "Not reported; the I-SPY2 contribution includes investigational arms." },
        overlapNote: "Not independent confirmation, and not the same quantity. Yau's 12 pooled cohorts include the MD Anderson cohort (protocols MDACC-LAB98-240 and MDACC-LAB02-010), which the paper cites to Symmans 2017, so some of the same patients may sit in both results; neither paper counts the overlap. What each adds is different: Symmans gives 10-year relapse-free survival rates by RCB class, counted from diagnosis in the MD Anderson paclitaxel-then-FAC cohorts, and is the only source of the card's rates; Yau gives one adjusted event-free survival hazard ratio per unit of RCB score across all 12 cohorts, counted from the start of neoadjuvant treatment, and this graph records no rate by class from it. The claim therefore rests its rates on Symmans alone and reads Yau as the per-unit gradient in a wider set of cohorts." },
      abstract("Yau et al., residual cancer burden pooled analysis (Lancet Oncology 2022)", "34902335",
        "RCB score was prognostic within each breast cancer subtype, with higher RCB score significantly associated with worse event-free survival.", "prognostic-association"),
      abstract("Yau et al., residual cancer burden pooled analysis (Lancet Oncology 2022)", "34902335",
        "Although variability in hormone receptor subtype definitions and treatment across patients are likely to affect prognostic performance, the association we observed between RCB and a patient's residual risk suggests that prospective evaluation of RCB could be considered to become part of standard pathology reporting after neoadjuvant therapy.", "prognostic-association"),
      // The size of the pooled analysis, which the aid's RCB card prints.
      abstract("Yau et al., residual cancer burden pooled analysis (Lancet Oncology 2022)", "34902335",
        "We analysed participant-level data from 5161 patients treated with neoadjuvant chemotherapy between Sept 12, 1994, and Feb 11, 2019.", "prognostic-association"),
    ],
  },
  {
    id: "rcb-still-prognostic-after-io",
    statement: "In I-SPY2's residual triple-negative disease, part of which had immunotherapy, each unit of RCB index carried an event-free survival hazard ratio of 1.92 (95% CI 1.62 to 2.28) after adjusting for treatment arm, and immunotherapy arms did no better than control at the same RCB (hazard ratio 1.13, 95% CI 0.63 to 2.01).",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_IO,
    evidence: [
      { result: "ispy2-efs-hr-per-rcb-unit-tnbc-residual-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "About a quarter of the residual-disease patients (95 of 356) were in immunotherapy arms; the model adjusts for arm.", clinicalStage: "Not restricted in the result.", subgroup: NOT_PRESPECIFIED } },
      { result: "ispy2-efs-hr-io-arm-vs-control-tnbc-residual-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "Compares immunotherapy arms with control within residual disease.", clinicalStage: "Not restricted in the result.", subgroup: NOT_PRESPECIFIED },
        overlapNote: "The same model's arm term: it says the RCB gradient does not need a separate correction for immunotherapy, as far as 95 patients can show." },
    ],
  },
  {
    id: "residual-lvi-prognosis",
    statement: "Lymphovascular invasion in the residual tumour was associated with worse disease-free survival after adjusting for RCB class (Lee, hazard ratio 3.379, 95% CI 2.217 to 5.151; 5-year disease-free survival 34.2% against 79.7%), and a second cohort found a smaller association with distant metastasis (Kennedy, hazard ratio 1.91, 95% CI 1.07 to 3.43).",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_IO,
    evidence: [
      { result: "lee-dfs-hr-lvi-residual-tnbc-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "No patient had immunotherapy.", clinicalStage: "Not restricted in the result." },
        overlapNote: "Lee used the same cohort to select LVI and RCB-III as risk factors and estimate the adjusted association, without external validation." },
      { result: "lee-dfs-5y-by-lvi-residual-tnbc", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "No patient had immunotherapy.", clinicalStage: "Not restricted in the result." },
        overlapNote: "The unadjusted rates behind the same comparison." },
      { result: "kennedy-ffdm-hr-lvsi-tnbc-residual", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "Treated 2000 to 2013; not reported.", clinicalStage: "Not restricted in the result." } },
    ],
  },
  {
    id: "residual-ctdna-prognosis",
    statement: "Circulating tumour DNA after neoadjuvant treatment adds to RCB class: in RCB-II or RCB-III triple-negative disease a positive end-of-treatment test carried an event-free survival hazard ratio of 3.71 (95% CI 1.23 to 11.21) adjusted for RCB class, T stage and nodes (Stecklein), and in I-SPY2 a negative test before surgery carried a distant recurrence hazard ratio of 0.14 within RCB-III.",
    kind: "prognosis",
    situation: { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-ii", "rcb-iii"] },
    evidence: [
      { result: "stecklein-efs-hr-ctdna-tnbc-rcb-2-3-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "19 of 80 in the registry had neoadjuvant immunotherapy.", clinicalStage: "Not restricted in the result.",
          subgroup: "The multivariable model was restricted to RCB-II and RCB-III because RCB-I had no events." } },
      { result: "magbanua-drfs-hr-ctdna-neg-t3-rcb-iii", direction: "supports", inference: "prognostic-association",
        applicability: { receptorStatus: "All subtypes; the triple-negative panels are in the supplement, not read.", neoadjuvantImmunotherapy: "154 patients were in checkpoint-inhibitor arms.",
          clinicalStage: "Not restricted in the result.", subgroup: "A group formed by response." } },
    ],
  },
  {
    id: "residual-tils-prognosis",
    statement: "In the Luen et al. pooled cohorts of residual triple-negative breast cancer (without reported immunotherapy), higher tumour-infiltrating lymphocytes were associated with fewer recurrences (hazard ratio 0.86 per 10% increment, 95% CI 0.79 to 0.92), by an estimate the abstract does not say was adjusted.",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_IO,
    evidence: [
      { result: "luen-rfs-hr-per-10pct-rd-tils-tnbc", direction: "supports", inference: "prognostic-association",
        applicability: { neoadjuvantImmunotherapy: "Not reported.", clinicalStage: "Not restricted in the result." } },
    ],
  },
  {
    id: "capecitabine-association-by-lvi-rcb3-risk",
    statement: "In the Lee et al. observational cohort without neoadjuvant immunotherapy, adjuvant capecitabine was associated with higher 5-year disease-free survival when 1 risk factor (lymphovascular invasion or RCB-III) was present (71.9% versus 44.2%, P = 0.027), but not when 0 factors (83.1% versus 81.7%, P = 0.548) or 2 factors (29.2% versus 14.6%, P = 0.066) were present.",
    kind: "effect",
    situation: RESIDUAL_WITHOUT_IO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "lee-dfs-5y-capecitabine-0-factor-residual-tnbc", direction: "disputes", inference: "observational-comparison",
        applicability: { clinicalStage: "Not restricted in the result.", subgroup: "Risk groups defined on the same data.",
          confounded: "Who was given capecitabine was the clinicians' choice; unadjusted rates." } },
      { result: "lee-dfs-5y-capecitabine-1-factor-residual-tnbc", direction: "supports", inference: "observational-comparison",
        applicability: { clinicalStage: "Not restricted in the result.", subgroup: "Risk groups defined on the same data.",
          confounded: "Who was given capecitabine was the clinicians' choice; unadjusted rates." } },
      { result: "lee-dfs-5y-capecitabine-2-factor-residual-tnbc", direction: "disputes", inference: "observational-comparison",
        applicability: { clinicalStage: "Not restricted in the result.", subgroup: "Risk groups defined on the same data; P = 0.066 did not reach statistical significance.",
          confounded: "Who was given capecitabine was the clinicians' choice; unadjusted rates." } },
    ],
  },
];
