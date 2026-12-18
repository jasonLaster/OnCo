import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import { ADJUVANT, BORDERLINE, LOCAL, MAINTENANCE, MET, OPERABLE, RESECTABLE, goodPS, lessFit } from "./situations";

const os = { endpoint: "overall-survival" } as const;
const dfs = { endpoint: "disease-free-survival", timeOrigin: "randomization" } as const;
const ae = { endpoint: "adverse-event" } as const;
const gem = ["gemcitabine"];
const nab = ["gemcitabine-nab-paclitaxel"];
const ff = ["folfirinox"];
const p24 = { situation: goodPS(ADJUVANT), intervention: ff, comparator: gem };
const later = { superseded: "The longer follow-up of the same trial replaces this estimate. The early cut is shown for comparison." };
const update = { analysis: "The MPACT authors describe the longer follow-up as post hoc." };
const line = (result: string, applicability: EvidenceLine["applicability"] = {}, overlapNote?: string): EvidenceLine =>
  ({ result, direction: "supports", inference: "randomized-comparison", applicability, overlapNote });
const pair = (id: string, { imprecise, ...notes }: EvidenceLine["applicability"] = {}) => [
  line(id + "-hr", imprecise ? { ...notes, imprecise } : notes, "The relative effect in this trial, with the same participants contributing the arm estimates."),
  line(id + "-median", notes, "Median times in the same comparison."),
];

export const trialClaims: ClaimInput[] = [
  {
    id: "panc-adjuvant-os", ...p24, kind: "effect", outcome: os,
    statement: "After primary resection, modified FOLFIRINOX improved survival over gemcitabine (final hazard ratio 0.68, 95% CI 0.54 to 0.85, medians 53.5 versus 35.5 months, 5-year survival 43.2% versus 31.4%). Three-year survival was 63.4% versus 48.6%.",
    evidence: [...pair("panc-p24-os-final"), line("panc-p24-os-5y"),
      line("panc-p24-os-3y", {}, "An earlier landmark for the same randomized patients.")],
  },
  {
    id: "panc-adjuvant-dfs", ...p24, kind: "effect", outcome: dfs,
    statement: "In PRODIGE 24 for resected pancreatic ductal adenocarcinoma, modified FOLFIRINOX improved disease-free survival over gemcitabine (final hazard ratio 0.66, 95% CI 0.54 to 0.82, P < 0.001; medians 21.4 versus 12.8 months; 5-year rates 26.1% versus 19.0%; early hazard ratio 0.58, medians 21.6 versus 12.8 months and 3-year rates 39.7% versus 21.4%).",
    evidence: [...pair("panc-p24-dfs-final"), line("panc-p24-dfs-5y"), ...pair("panc-p24-dfs-early", later),
      line("panc-p24-dfs-3y", {}, "The same patients at the earlier landmark.")],
  },
  {
    id: "panc-adjuvant-harm", ...p24, kind: "safety", outcome: ae,
    statement: "In PRODIGE 24 for resected pancreatic ductal adenocarcinoma, grade 3 or 4 adverse events occurred in 75.9% with modified FOLFIRINOX versus 52.9% with gemcitabine.",
    evidence: [line("panc-p24-ae")],
  },
  {
    id: "panc-gemcap-os", situation: { ...ADJUVANT, performanceStatus: ["0-1", "2"] }, intervention: [...gem, "capecitabine"], comparator: gem, kind: "effect", outcome: os,
    statement: "After primary surgery, adding capecitabine to gemcitabine improved median survival from 28.4 to 31.6 months at longer follow-up (hazard ratio 0.83, 95% CI 0.71 to 0.98), following medians of 25.5 and 28.0 months in the original report (hazard ratio 0.82).",
    evidence: [...pair("panc-espac4-os-long"), ...pair("panc-espac4-os-primary", {
      superseded: "The initial analysis included 730 of the 732 patients in the long-term report. Both publications describe the same trial.",
    })],
  },
  {
    id: "panc-preopanc", situation: goodPS(OPERABLE), intervention: gem, comparator: gem, kind: "effect", outcome: os,
    statement: "Across resectable and borderline disease, gemcitabine chemoradiotherapy before surgery improved survival over immediate surgery with adjuvant gemcitabine in both strategies (long-term hazard ratio 0.73, 95% CI 0.56 to 0.96, medians 15.7 versus 14.3 months, 5-year rates 20.5% versus 6.5%).",
    evidence: [...pair("panc-preopanc-os-long"), line("panc-preopanc-os-5y")],
  },
  {
    id: "panc-norpact", situation: goodPS(RESECTABLE), intervention: ff, kind: "effect", outcome: os,
    statement: "In suspected resectable pancreatic head adenocarcinoma, NORPACT-1 found no survival advantage with preoperative FOLFIRINOX over surgery first (60% versus 73% alive at 18 months by intention to treat).",
    evidence: [line("panc-norpact-os-18m")],
  },
  {
    id: "panc-espac5", situation: goodPS(BORDERLINE), intervention: ff, kind: "rate", outcome: os,
    statement: "In borderline resectable pancreatic head cancer, 1-year survival was 84% with preoperative FOLFIRINOX and 39% with immediate surgery in a small multi-arm trial whose primary outcomes were recruitment and resection.",
    evidence: [line("panc-espac5-os-1y")],
  },
  {
    id: "panc-borderline-modified", situation: BORDERLINE, intervention: ff, kind: "rate", outcome: os,
    statement: "With 8 cycles of preoperative modified FOLFIRINOX every 2 weeks, 66.7% of evaluable patients in the Alliance chemotherapy arm were alive at 18 months.",
    evidence: [{ result: "panc-alliance-os-18m", direction: "supports", inference: "single-arm" }],
  },
  {
    id: "panc-fields", situation: { ...LOCAL, performanceStatus: ["0-1", "2"] }, intervention: ["optune", ...nab], comparator: nab, kind: "effect", outcome: os,
    statement: "In locally advanced disease, adding tumour treating fields to gemcitabine and nab-paclitaxel improved median survival from 14.2 to 16.2 months (hazard ratio 0.82, 95% CI 0.68 to 0.99).",
    evidence: pair("panc-panova-os"),
  },
  {
    id: "panc-fields-skin", situation: LOCAL, intervention: ["optune", ...nab], kind: "safety", outcome: ae,
    statement: "The trial reported device-related skin reactions in 76.3% of patients using tumour treating fields.",
    evidence: [{ result: "panc-panova-skin", direction: "supports", inference: "rate-description" }],
  },
  {
    id: "panc-folfirinox-os", situation: goodPS(MET), intervention: ff, comparator: gem, kind: "effect", outcome: os,
    statement: "With metastatic disease and ECOG 0 or 1, first-line FOLFIRINOX every 2 weeks improved median survival to 11.1 months versus 6.8 with gemcitabine (hazard ratio 0.57, 95% CI 0.45 to 0.73).",
    evidence: pair("panc-p4-os"),
  },
  {
    id: "panc-folfirinox-fever", situation: goodPS(MET), intervention: ff, kind: "safety", outcome: ae,
    statement: "In PRODIGE 4 (Conroy and colleagues) for metastatic pancreatic cancer, febrile neutropenia occurred in 5.4% of patients in the FOLFIRINOX arm.",
    evidence: [{ result: "panc-p4-fever", direction: "supports", inference: "rate-description" }],
  },
  {
    id: "panc-mpact-os", situation: MET, intervention: nab, comparator: gem, kind: "effect", outcome: os,
    statement: "In MPACT, adding nab-paclitaxel to gemcitabine improved survival for people with Karnofsky scores of at least 70 (hazard ratio 0.72, 95% CI 0.62 to 0.83, medians 8.5 versus 6.7 months initially and 8.7 versus 6.6 months at post hoc follow-up).",
    evidence: [...pair("panc-mpact-os-long", update), ...pair("panc-mpact-os-primary", later)],
  },
  {
    id: "panc-mpact-less-fit", situation: lessFit(MET), intervention: nab, comparator: gem, kind: "translation",
    statement: "Applying MPACT to someone unable to tolerate FOLFIRINOX but able to have a gentler combination requires a separate assessment of fitness.",
    premises: ["panc-mpact-os", "panc-nice-less-fit"],
    assumptions: [
      {
        id: "mpact-benefit-in-less-fit-patients",
        kind: "effect-homogeneity",
        statement: "The trial effect carries to people who meet the local fitness and access criteria. MPACT selected by Karnofsky score and did not require FOLFIRINOX intolerance.",
        from: ["panc-mpact-os"],
        bridges: ["treatmentFitness"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
      },
    ],
  },
  {
    id: "panc-neuropathy", situation: MET, intervention: nab, comparator: gem, kind: "safety", outcome: ae,
    statement: "In MPACT for metastatic pancreatic cancer, grade 3 or higher neuropathy occurred in 17% with nab-paclitaxel plus gemcitabine versus 1% with gemcitabine alone.",
    evidence: [line("panc-mpact-neuropathy")],
  },
  {
    id: "panc-nalirifox-os", situation: goodPS(MET), intervention: ["nalirifox"], comparator: nab, kind: "effect", outcome: os,
    statement: "For untreated metastatic disease with good performance status, NALIRIFOX improved median survival to 11.1 months versus 9.2 with gemcitabine and nab-paclitaxel (hazard ratio 0.83, 95% CI 0.70 to 0.99).",
    evidence: pair("panc-napoli-os"),
  },
  {
    id: "panc-nalirifox-harm", situation: goodPS(MET), intervention: ["nalirifox"], comparator: nab, kind: "safety", outcome: ae,
    statement: "In NAPOLI-3 for metastatic pancreatic cancer, grade 3 or higher treatment-emergent adverse events occurred in 87% (322 of 370) on NALIRIFOX versus 86% (326 of 379) on nab-paclitaxel plus gemcitabine.",
    evidence: [{ result: "panc-napoli-ae", direction: "supports", inference: "rate-description" }],
  },
  {
    id: "panc-gemcap-harm", kind: "safety", situation: { ...ADJUVANT, performanceStatus: ["0-1", "2"] }, intervention: [...gem, "capecitabine"], comparator: gem, outcome: ae,
    statement: "In ESPAC-4 after resection of pancreatic cancer, grade 3 or 4 adverse events were reported by 226 of 359 treated patients on gemcitabine plus capecitabine versus 196 of 366 on gemcitabine alone.",
    evidence: [{ result: "panc-espac4-ae", direction: "supports", inference: "rate-description" }],
  },
  {
    id: "panc-preopanc-harm", kind: "safety", situation: goodPS(OPERABLE), intervention: gem, comparator: gem, outcome: ae,
    statement: "In PREOPANC, serious adverse events affected 52% with preoperative chemoradiotherapy versus 41% with immediate surgery.",
    evidence: [line("panc-preopanc-sae")],
  },
  {
    id: "panc-triplet-choice", kind: "translation", situation: goodPS(MET),
    statement: "For a fit patient, the separate randomized comparisons support discussing both regimens but leave their relative survival benefit unresolved.",
    premises: ["panc-folfirinox-os", "panc-nalirifox-os", "panc-no-triplet-comparison"],
    regimen: "nalirifox-versus-folfirinox",
    assumptions: [{
      id: "patient-fits-both-trials", kind: "baseline-exchangeability",
      statement: "Each regimen's survival result against its own comparator is read for one choice between the two. The patient meets both trials’ fitness requirements. The comparators differ, so even matching median survival times cannot establish equivalence.",
      from: ["panc-folfirinox-os", "panc-nalirifox-os"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: "panc-no-triplet-comparison",
    }],
  },
  {
    id: "panc-maintenance-harm", kind: "safety", situation: MAINTENANCE, intervention: ["olaparib"], outcome: ae,
    statement: "Grade 3 or higher adverse events occurred in 40% with olaparib maintenance versus 23% with placebo.",
    evidence: [line("panc-polo-ae")],
  },
  {
    id: "panc-maintenance-pfs", situation: MAINTENANCE, intervention: ["olaparib"], kind: "effect", outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    statement: "Among germline BRCA carriers without progression during first-line platinum, olaparib improved progression-free survival from maintenance randomization versus placebo (7.4 versus 3.8 months, hazard ratio 0.53).",
    evidence: pair("panc-polo-pfs"),
  },
  {
    id: "panc-maintenance", situation: MAINTENANCE, intervention: ["olaparib"], kind: "effect", outcome: os,
    statement: "For germline BRCA carriers without progression after at least 16 weeks of first-line platinum, maintenance olaparib showed no clear overall survival advantage over placebo (19.0 versus 19.2 months, hazard ratio 0.83, 95% CI 0.56 to 1.22).",
    evidence: pair("panc-polo-os", { imprecise: "The interval includes both benefit and harm. Delayed progression does not establish longer life." }),
  },
];
