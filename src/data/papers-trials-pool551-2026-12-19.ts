import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });
const reading = (pmcid: string) => ({
  version: "published" as const, source: "PubMed Central", pmcid, accessed: asOf,
  url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/",
});
const links = (nct: string, pmcid: string) => [
  { label: "ClinicalTrials.gov", url: registry(nct).url },
  { label: "Full report", url: reading(pmcid).url },
];

export const trialsPool551: TrialInput[] = [
  {
    asOf, kind: "trial", id: "everest-s0931", name: "EVEREST (SWOG S0931)", aka: ["EVEREST", "S0931", "SWOG S0931"],
    nct: "NCT01120249", phase: "3", status: "completed", sponsor: "SWOG Cancer Research Network", enrolled: 1545,
    setting: "Fully resected renal cell carcinoma at intermediate-high or very-high risk of recurrence after nephrectomy: adjuvant everolimus for 54 weeks versus placebo",
    tldr: "EVEREST tested a year of adjuvant everolimus against placebo after kidney cancer surgery across 1,545 patients, including prespecified papillary and chromophobe subgroups.",
    summary: "EVEREST (SWOG S0931, NCT01120249) was a double-blind, placebo-controlled phase 3 trial run by the SWOG Cancer Research Network across 398 sites in the United States. Between April 2011 and September 2016 it randomly assigned 1,545 adults with fully resected, non-metastatic renal cell carcinoma at intermediate-high or very-high risk of recurrence to 54 weeks of oral everolimus or matching placebo.\n\nEligibility included both clear-cell and non-clear-cell histologies other than collecting duct or medullary carcinoma. The curated publication linked here reports the prespecified secondary analysis of the papillary and chromophobe subgroups; the primary trial report covering the full cohort has not yet been read into OnCo.",
    result: "In the prespecified papillary and chromophobe subgroup report, confidence intervals for recurrence-free and overall survival crossed no effect, while severe adverse events were much more frequent with everolimus.",
    drugs: ["everolimus"], cancers: ["rcc"], terms: ["neoadjuvant-adjuvant", "nephrectomy"],
    links: links("NCT01120249", "PMC11304111"),
    keyPapers: ["paper-everest-non-clear-cell-rcc"],
  },
];

export const papersPool551: PaperInput[] = [
  {
    asOf, kind: "paper", id: "paper-everest-non-clear-cell-rcc",
    name: "Adjuvant everolimus in papillary and chromophobe renal cell carcinoma in EVEREST",
    journal: "JAMA Network Open", year: 2024, authors: "Gulati S, Tangen C, Ryan CW, et al.",
    pmid: "39106067", doi: "10.1001/jamanetworkopen.2024.25288", reading: reading("PMC11304111"),
    paperType: "rct", studyRole: "secondary-analysis", trials: ["everest-s0931"], registrations: [registry("NCT01120249")],
    analysisTiming: { medianFollowUpMonths: 76 },
    cancers: ["rcc"], drugs: ["everolimus"], terms: ["neoadjuvant-adjuvant", "nephrectomy"],
    links: links("NCT01120249", "PMC11304111"),
    tldr: "In prespecified EVEREST subgroups with resected papillary or chromophobe kidney cancer, adjuvant everolimus showed no clear recurrence-free or overall survival difference over placebo, while nearly half of treated patients had a grade 3 or higher adverse event.",
    summary: "This prespecified secondary analysis of the double-blind phase 3 EVEREST trial examined 109 patients with papillary renal cell carcinoma and 99 patients with chromophobe renal cell carcinoma after complete nephrectomy. Patients were randomly assigned to 54 weeks of oral everolimus or matching placebo and followed for a median of 76 months.\n\nIn both histology cohorts, confidence intervals for recurrence-free survival and overall survival were wide and crossed no effect, so the results neither show a difference nor rule one out. Grade 3 or higher adverse events and early treatment discontinuation were substantially more common with everolimus than with placebo.",
    findings: [
      "In papillary renal cell carcinoma (57 everolimus, 52 placebo), five-year recurrence-free survival was 62% versus 70% (hazard ratio 1.19, 95% confidence interval 0.61 to 2.33; p = 0.61) and five-year overall survival was 76% versus 82% (hazard ratio 1.47, 95% confidence interval 0.67 to 3.24; p = 0.34; 26 deaths).",
      "In chromophobe renal cell carcinoma (53 everolimus, 46 placebo), five-year recurrence-free survival was 79% versus 77% (hazard ratio 0.89, 95% confidence interval 0.37 to 2.13; p = 0.79) and five-year overall survival was 89% in both groups (hazard ratio 0.93, 95% confidence interval 0.33 to 2.65; p = 0.89; 14 deaths).",
      "In the combined non-clear-cell safety cohort, the results text reports grade 3 or higher adverse events in 48% with everolimus versus 9% with placebo and any-grade treatment-related adverse events in 97 of 101 (96%) versus 66 of 81 (81%), with no treatment-related deaths.",
      "Early discontinuation before 54 weeks occurred in 31 of 57 (54%) everolimus versus 15 of 52 (29%) placebo patients with papillary disease, and 27 of 53 (51%) versus 12 of 46 (26%) with chromophobe disease.",
    ],
    whatItMeans: "These subgroup data do not support routine adjuvant everolimus after surgery for papillary or chromophobe kidney cancer, though small event counts leave wide uncertainty.",
    caveats: [
      "The papillary and chromophobe subgroups were underpowered for survival comparisons, and histology was not centrally reviewed.",
      "The abstract and discussion misstate the lower bound of the chromophobe recurrence-free survival 95% confidence interval as 0.89 instead of 0.37.",
      "Safety denominators and placebo rates differ between the text (any-grade treatment-related adverse events 97 of 101 and 66 of 81; grade 3 or higher 48% versus 9%) and Table 2 (headers n = 110 everolimus and n = 95 placebo; maximum-grade any adverse events sum to 48 grade 3 to 4 events with everolimus and 12 of 95, or 13%, with placebo). The supplement flow chart supports the Table 2 group sizes. Supplement eTable 1, read from a page image, gives an adverse event or side effect as the reason for 18 of 31 early stops on everolimus in papillary disease and 21 of 27 in chromophobe disease.",
    ],
  },
  {
    asOf, kind: "paper", id: "paper-checkmate-214-tfs-5-year",
    name: "Five-year treatment-free survival and partitioned survival in CheckMate 214",
    journal: "Journal for ImmunoTherapy of Cancer", year: 2024, authors: "Mantia CM, Jegede OA, Plimack ER, et al.",
    pmid: "39060019", doi: "10.1136/jitc-2024-009495", reading: reading("PMC11284827"),
    paperType: "rct", studyRole: "secondary-analysis", trials: ["checkmate-214"], registrations: [registry("NCT02231749")],
    cancers: ["rcc", "clear-cell-rcc"], drugs: ["nivolumab", "ipilimumab", "sunitinib"], terms: ["imdc-risk"],
    links: links("NCT02231749", "PMC11284827"),
    tldr: "Over 60 months of follow-up in CheckMate 214, people assigned nivolumab plus ipilimumab spent more restricted mean time alive and off systemic treatment than those assigned sunitinib in both favourable-risk and intermediate or poor-risk kidney cancer.",
    summary: "This secondary partitioned survival analysis of the open-label phase 3 CheckMate 214 trial divided the first 60 months from randomisation across 1,096 patients with untreated advanced clear-cell renal cell carcinoma into time on protocol therapy, treatment-free survival before subsequent systemic therapy or death, and survival after starting subsequent therapy. Time on therapy and treatment-free survival were further split into time with and without grade 2 or higher and grade 3 or higher treatment-related adverse events.\n\nMean treatment-free survival over 60 months was longer with nivolumab plus ipilimumab than with sunitinib across favourable-risk, intermediate or poor-risk, and overall populations, even though time off therapy with persistent treatment-related adverse events was also longer with immunotherapy.",
    findings: [
      "In the intent-to-treat population (550 nivolumab plus ipilimumab, 546 sunitinib), 60-month restricted mean treatment-free survival was 11.1 versus 4.4 months, a difference of 6.7 months (95% confidence interval 5.1 to 8.4), and 18% versus 5% were alive and treatment-free at 60 months.",
      "In IMDC favourable-risk disease (125 versus 124), 60-month restricted mean treatment-free survival was 14.4 versus 5.5 months, a difference of 8.9 months (95% confidence interval 4.9 to 12.8), including 5.0 versus 2.1 months with grade 2 or higher treatment-related adverse events; 60-month restricted mean overall survival was 47.9 versus 49.2 months.",
      "In IMDC intermediate or poor-risk disease (425 versus 422), 60-month restricted mean treatment-free survival was 10.1 versus 4.1 months, a difference of 6.1 months (95% confidence interval 4.2 to 7.9), including 4.0 versus 2.0 months with grade 2 or higher treatment-related adverse events; 60-month restricted mean overall survival was 38.6 versus 32.2 months.",
      "Across all randomised patients, 148 of 550 (26.9%) on nivolumab plus ipilimumab and 71 of 546 (13.0%) on sunitinib discontinued protocol therapy because of study drug toxicity.",
    ],
    whatItMeans: "Partitioned survival shows how time alive is split between active treatment, treatment-free periods and ongoing side effects, complementing standard overall survival endpoints.",
    caveats: [
      "Treatment-free survival is an exploratory partitioned survival measure based on 60-month restricted mean durations with bootstrap confidence intervals, not a primary trial endpoint.",
      "Later reports of CheckMate 214 provide longer overall survival follow-up; these 60-month overall survival figures do not replace those later analyses.",
      "Subgroup comparisons by baseline features such as sarcomatoid histology, nephrectomy, neutrophil-to-lymphocyte ratio, metastasis site and PD-L1 status were descriptive and shown mainly in figures without complete table denominators.",
    ],
  },
  {
    asOf, kind: "paper", id: "paper-checkmate-238-postrecurrence",
    name: "Postrecurrence systemic therapy outcomes after adjuvant immunotherapy in CheckMate 238",
    journal: "Journal of Clinical Oncology", year: 2024, authors: "Weber J, Del Vecchio M, Mandalá M, et al.",
    pmid: "39102624", doi: "10.1200/JCO.23.01448", reading: reading("PMC11527380"),
    paperType: "rct", studyRole: "secondary-analysis", trials: ["checkmate-238"], registrations: [registry("NCT02388906")],
    analysisTiming: { dataCutoff: "2021-03-16" },
    cancers: ["melanoma", "stage-iii-melanoma", "advanced-melanoma"], drugs: ["nivolumab", "ipilimumab"],
    links: links("NCT02388906", "PMC11527380"),
    tldr: "In descriptive post hoc follow-up of CheckMate 238 patients who had an unresectable melanoma recurrence and started subsequent systemic therapy, observed progression-free and overall survival from the start of next-line therapy were longer after late than early recurrence.",
    summary: "This post hoc descriptive analysis of CheckMate 238 followed patients with resected stage IIIB, IIIC or IV melanoma who developed an unresectable recurrence after adjuvant nivolumab (198 of 453) or adjuvant ipilimumab (232 of 453) at a minimum trial follow-up of 62.0 months (data cutoff 16 March 2021). Subsequent systemic therapy was given to 89 early-recurrence and 54 late-recurrence patients in the nivolumab group and 123 early-recurrence and 52 late-recurrence patients in the ipilimumab group.\n\nProgression-free survival and overall survival were measured from the initiation of first subsequent systemic therapy rather than from randomisation. Because recurrence timing and the choice of next-line regimen were not randomised, these figures describe observed postrecurrence trajectories rather than causal treatment effects.",
    findings: [
      "Among patients who received subsequent systemic therapy, 24-month postrecurrence progression-free survival from next-line therapy initiation was 21% after adjuvant nivolumab and 22% after adjuvant ipilimumab, and median postrecurrence overall survival was 23.8 months (24-month rate 49%) and 37.4 months (24-month rate 61%), respectively.",
      "In the adjuvant nivolumab group, patients recurring after more than 12 months versus within 12 months had median postrecurrence progression-free survival of 12.4 versus 4.7 months (24-month rates 31% versus 16%) and median postrecurrence overall survival of 42.8 versus 19.8 months (24-month rates 73% versus 37%).",
      "In the adjuvant ipilimumab group, patients recurring after more than 12 months versus within 12 months had median postrecurrence progression-free survival of 14.1 versus 7.2 months (24-month rates 34% versus 17%) and median postrecurrence overall survival of 45.0 versus 29.7 months (24-month rates 67% versus 59%).",
      "Among early-recurrence patients given subsequent systemic therapy, observed 24-month progression-free survival was 26% (post-nivolumab) and 24% (post-ipilimumab) with BRAF and MEK inhibitors, versus 8% and 15% with anti-PD-(L)1 agents; among post-nivolumab patients given subsequent anti-PD-(L)1 therapy, 24-month overall survival was 71% with late recurrence versus 17% with early recurrence.",
    ],
    whatItMeans: "Longer observed survival after late recurrence likely reflects disease biology and treatment selection as well as subsequent drug activity; non-randomised postrecurrence cohorts cannot establish which next-line regimen works best.",
    caveats: [
      "All comparisons were post hoc, descriptive and unadjusted, with no formal hypothesis testing and no randomisation by recurrence timing or subsequent systemic therapy.",
      "Time for postrecurrence progression-free and overall survival started at initiation of subsequent systemic therapy, not randomisation, and excludes patients who did not recur or did not receive systemic therapy after recurrence.",
      "Numbers of patients in individual subsequent-regimen subsets were small and are reported only in figures and online-only appendices not included in the PubMed Central XML.",
    ],
  },
  {
    asOf, kind: "paper", id: "paper-aspen-hrqol",
    name: "Health-related quality of life with zanubrutinib versus ibrutinib in ASPEN",
    journal: "Future Oncology", year: 2024, authors: "Tedeschi A, Tam CS, Owen RG, et al.",
    pmid: "39072392", doi: "10.1080/14796694.2024.2355079", reading: reading("PMC11485878"),
    paperType: "rct", studyRole: "secondary-analysis", trials: ["aspen-wm"], registrations: [registry("NCT03053440")],
    analysisTiming: { medianFollowUpMonths: 48.3 },
    cancers: ["waldenstrom"], drugs: ["zanubrutinib", "ibrutinib"],
    links: links("NCT03053440", "PMC11485878"),
    tldr: "In exploratory quality-of-life analyses from the open-label ASPEN trial in MYD88-mutated Waldenström macroglobulinaemia, zanubrutinib exceeded the 5-point meaningful-change threshold over ibrutinib for diarrhoea and nausea or vomiting at Cycle 4, with wider differences in a post-randomisation subset who reached very good partial response.",
    summary: "This secondary analysis of the open-label phase 3 ASPEN trial evaluated exploratory patient-reported outcomes in a trial of 201 randomised patients with MYD88 L265P Waldenström macroglobulinaemia (102 zanubrutinib, 99 ibrutinib) using the EORTC QLQ-C30 and EQ-5D-5L visual analogue scale across predefined cycles through Cycle 25. A mean between-arm difference of at least 5 points from baseline was defined as clinically meaningful.\n\nIn the intent-to-treat mixed model for repeated measures, clinically meaningful differences favouring zanubrutinib occurred at Cycle 4 for diarrhoea and nausea or vomiting, whereas other key domains improved in both arms without significant between-arm differences. Larger differences in diarrhoea, physical functioning and fatigue appeared in the subgroup achieving very good partial response by Cycle 25, a group formed after randomisation.",
    findings: [
      "In the intent-to-treat population at Cycle 4, least-squares mean differences from baseline for zanubrutinib versus ibrutinib exceeded the 5-point meaningful-change threshold for diarrhoea (-7.26 points, 95% confidence interval -12.62 to -1.90; nominal p = 0.01) and nausea or vomiting (-5.57 points, 95% confidence interval -9.49 to -1.66; nominal p = 0.01).",
      "Among patients reaching very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib), least-squares mean differences exceeded the 5-point threshold at Cycle 4 for diarrhoea (-19.83 points, 95% confidence interval -33.43 to -6.24; nominal p = 0.0053) and nausea or vomiting (-10.98 points, 95% confidence interval -22.21 to 0.24; nominal p = 0.0549, confidence interval crossing zero).",
      "In the same post-randomisation responder subset, physical functioning differed by 10.42 points at Cycle 7 (95% confidence interval 0.57 to 20.28; nominal p = 0.0387) and 10.45 points at Cycle 25 (95% confidence interval 0.12 to 20.79; nominal p = 0.0476), while fatigue differed by -11.76 points at Cycle 7 (95% confidence interval -22.24 to -1.28; nominal p = 0.0288) and -13.53 points at Cycle 25 (95% confidence interval -25.00 to -2.06; nominal p = 0.0220).",
      "Mean EQ-5D-5L visual analogue scale change from baseline in the intent-to-treat population was 9.3 versus 7.1 at Cycle 4, 13.7 versus 9.0 at Cycle 13, and 11.6 versus 10.1 at Cycle 25 (paired baseline-and-visit respondents).",
    ],
    whatItMeans: "Exploratory questionnaires suggest less early gastrointestinal symptom burden with zanubrutinib than ibrutinib, but open-label reporting, nominal testing and post-randomisation responder selection limit firm causal conclusions.",
    caveats: [
      "ASPEN was open-label, patient-reported outcomes were exploratory, and all between-arm p values were nominal without multiplicity adjustment.",
      "Comparisons in the very good partial response by Cycle 25 population (31 versus 17 patients) condition on a post-randomisation outcome and include small numbers of questionnaire respondents.",
      "Only 61 of 102 zanubrutinib and 62 of 99 ibrutinib patients had baseline EQ-5D-5L visual analogue scale scores, reducing paired change-from-baseline denominators. For the EORTC QLQ-C30 scores, the number of patients in the model is not printed, and fewer people completed the questionnaire at later cycles.",
    ],
  },
];
