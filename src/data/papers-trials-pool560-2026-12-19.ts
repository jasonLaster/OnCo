import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";

function sources(
  pmid: string,
  pmcid: string,
  doi: string,
  nct: string,
  year: number,
  relation: "primary-study" | "parent-trial" = "parent-trial",
) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  const registry = "https://clinicaltrials.gov/study/" + nct;
  return {
    asOf,
    pmid,
    doi,
    year,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry, relation }],
    links: [
      { label: "Full report and supplements", url },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "ClinicalTrials.gov " + nct, url: registry },
    ],
  };
}

const euroEwing99Sources = sources(
  "36250317",
  "PMC10092329",
  "10.1002/ijc.34326",
  "NCT00020566",
  2023,
  "parent-trial",
);

const dcvaxSources = sources(
  "36394838",
  "PMC9673026",
  "10.1001/jamaoncol.2022.5370",
  "NCT00045968",
  2023,
  "primary-study",
);

const dcvaxCommentLinks = [
  { label: "Comment: Mandel and de Groot (JAMA Oncology 2023)", url: "https://pubmed.ncbi.nlm.nih.gov/37200018/" },
  { label: "Comment: Rahman, Ventz, and Trippa (JAMA Oncology 2023)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10703348/" },
];

export const trialsPool560: TrialInput[] = [
  {
    kind: "trial",
    asOf,
    id: "euro-ewing99",
    name: "Euro-EWING99",
    aka: ["EURO-E.W.I.N.G.99", "Euro-EWING 99", "EE99"],
    nct: "NCT00020566",
    phase: "3",
    status: "completed",
    enrolled: 1200,
    enrolledNote:
      "ClinicalTrials.gov lists 1,200 estimated participants across the full Euro-EWING99 programme (R1, R2Loc, R2Pulm and R3). The R1 standard-risk consolidation randomisation included 856 patients across 13 European countries; the French late-toxicity report covers 172 of 267 French R1 randomised patients who were alive and relapse-free at 5 years with long-term follow-up data.",
    yearReported: 2014,
    sponsor: "University of Leicester",
    setting:
      "Newly diagnosed Ewing sarcoma treated with six induction cycles of vincristine, ifosfamide, doxorubicin and etoposide (VIDE) followed by risk-adapted consolidation; in the R1 standard-risk randomisation, seven cycles of vincristine, dactinomycin and cyclophosphamide (VAC) versus vincristine, dactinomycin and ifosfamide (VAI)",
    tldr: "A large European phase 3 Ewing sarcoma trial programme after VIDE induction. In its R1 standard-risk randomisation, long-term French follow-up of 5-year relapse-free survivors found more persistent kidney toxicity with ifosfamide consolidation (VAI) than with cyclophosphamide (VAC), while cardiac and gonadal toxicity showed no clear difference between arms.",
    summary:
      "Euro-EWING99 (NCT00020566) was an international European phase 3 programme evaluating risk-adapted consolidation after six cycles of VIDE induction chemotherapy in Ewing sarcoma, with 1,200 estimated participants registered on ClinicalTrials.gov across all risk strata. In the R1 standard-risk randomisation (856 patients across 13 European countries), seven consolidation courses of VAC (cyclophosphamide) were compared with seven courses of VAI (ifosfamide); an earlier main trial report established non-inferiority of VAC versus VAI. This record currently ingests the 2023 French late-toxicity analysis of 172 of 267 French R1 randomised patients alive and relapse-free at 5 years with long-term follow-up data. Euro-EWING99 is distinct from the later Euro Ewing 2012 trial (ISRCTN54540667).",
    result:
      "French R1 5-year relapse-free survivor cohort (n = 172; median follow-up 10 years): 10-year cumulative kidney toxicity was 43.0% with VAI versus 25.7% with VAC (p = 0.02), driven by glomerular toxicity (31.1% versus 13.1%, p < 0.01); 10-year conditional event-free survival was 93% with VAC versus 95% with VAI (p = 0.63).",
    cancers: ["ewing-sarcoma"],
    drugs: ["vincristine", "ifosfamide", "doxorubicin", "etoposide", "dactinomycin", "cyclophosphamide"],
    keyPapers: ["paper-euro-ewing99-r1-late-toxicity-corvest-2023"],
    links: [
      { label: "ClinicalTrials.gov NCT00020566", url: "https://clinicaltrials.gov/study/NCT00020566" },
      ...euroEwing99Sources.links.slice(0, 3),
    ],
  },
];

export const papersPool560: PaperInput[] = [
  {
    ...euroEwing99Sources,
    kind: "paper",
    id: "paper-euro-ewing99-r1-late-toxicity-corvest-2023",
    name: "Euro-EWING99-R1 French late toxicity analysis of cyclophosphamide (VAC) versus ifosfamide (VAI) consolidation in standard-risk Ewing sarcoma",
    authors: "Corvest V, Marec-Bérard P, Lervat C, et al.",
    journal: "International Journal of Cancer",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["euro-ewing99"],
    cancers: ["ewing-sarcoma"],
    drugs: ["vincristine", "ifosfamide", "doxorubicin", "etoposide", "dactinomycin", "cyclophosphamide"],
    participants: 172,
    sampleFlow: [
      { stage: "Randomised in Euro-EWING99-R1 across 13 European countries", n: 856 },
      { stage: "French patients randomised in Euro-EWING99-R1", n: 267 },
      { stage: "Alive and relapse-free at 5 years in France", n: 204 },
      { stage: "With long-term cardiac, kidney or gonadal follow-up data (84 VAC, 88 VAI)", n: 172 },
    ],
    tldr: "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1, 10-year cumulative kidney toxicity was higher with ifosfamide consolidation (VAI, 43.0%) than with cyclophosphamide consolidation (VAC, 25.7%), driven by glomerular damage, while cardiac and gonadal toxicities showed no clear difference between arms. Both arms were formed from people who had already survived five years without relapse.",
    summary:
      "This secondary late-effects analysis examined 172 of 267 French patients randomised in the Euro-EWING99-R1 standard-risk Ewing sarcoma trial (NCT00020566) who were alive and relapse-free at 5 years and had long-term follow-up data (84 assigned VAC and 88 assigned VAI). All patients received six common induction cycles of VIDE containing ifosfamide before seven consolidation cycles of VAC or VAI; median cumulative alkylator doses in the analysed cohort were 59.4 g/m² ifosfamide and 9.7 g/m² cyclophosphamide in VAC (theoretical 60 and 10.5 g/m²) versus 97.1 g/m² ifosfamide and no cyclophosphamide in VAI (theoretical 102 g/m²). An earlier main European trial report established non-inferiority of VAC versus VAI for efficacy (background only; not bound here). Over a median follow-up of 10 years from diagnosis (range 5 to 17 years), late cardiac, kidney and gonadal toxicities and conditional 10-year event-free survival were assessed.",
    findings: [
      "Among 172 survivors alive and relapse-free at 5 years, conditional 10-year event-free survival from diagnosis was 94% (95% CI 90% to 98%): 93% with VAC versus 95% with VAI (p = 0.63; a non-significant difference does not establish equivalence), with five late relapses and five second malignant neoplasms.",
      "Ten-year cumulative persistent kidney toxicity was 34.8% (95% CI 26.8% to 42.0%) overall and higher with VAI than with VAC (43.0% versus 25.7%, p = 0.02), driven by glomerular toxicity (31.1% versus 13.1%, p < 0.01) while tubular toxicity was 19.1% versus 15.8% (p = 0.54). Ten-year persistent cardiac toxicity was 4.4% (95% CI 1.1% to 7.6%) overall (6.8% VAC versus 2.3% VAI, p = 0.21). Gonadal toxicity affected 18 of 66 pubertal men (27.3%; among 43 evaluated, 54.2% VAI versus 26.3% VAC, p = 0.12) and 19 of 67 pubertal women (28.4%; 38.2% VAC versus 18.2% VAI, p = 0.10).",
    ],
    whatItMeans:
      "After VIDE induction, persistent glomerular kidney toxicity was more frequent among survivors given further ifosfamide (VAI) than among those switched to cyclophosphamide (VAC), with no clear difference in gonadal toxicity; however, because inclusion depended on 5-year relapse-free survival and available French follow-up data, arm comparisons are post-randomisation and descriptive.",
    caveats: [
      "Only 172 of 267 French randomised patients (out of 856 in Europe) were analysed: selection required being alive and relapse-free at 5 years with available long-term follow-up data, which occurred after randomisation and came from a single country.",
      "The number of patients evaluated varied widely by organ system (111 cardiac, 130 glomerular, 76 tubular, 65 proteinuria, 43 evaluated men and 67 pubertal women), and cumulative probability curves treated the whole 172-patient cohort as denominator to mitigate detection bias. Non-significant p values for event-free survival, cardiac toxicity and gonadal toxicity do not prove similarity between arms.",
      "Internal table conflict: Results section 3.1 and Supplementary Table 1 report two deaths from late relapses among the analysed cohort (one in VAC at 10 years, one in VAI at 12 years), whereas Table 1 lists one death in the 172 included patients and one death in the 32 excluded patients.",
      "The printed p values also disagree. Figure 2 prints P = .42 for cardiac toxicity and P < .01 for kidney toxicity, whereas the text and Supplementary Tables 3 and 4 print 0.21 and 0.02. The recorded results use the text and supplement values.",
      "The paper does not define the treatment counted as kidney failure treatment (9 of 75 with VAI, 1 of 67 with VAC). It graded all persistent kidney toxicity as grade 1 or 2, so these counts should not be read as dialysis or transplant.",
    ],
  },
  {
    ...dcvaxSources,
    links: [...dcvaxSources.links, ...dcvaxCommentLinks],
    kind: "paper",
    id: "paper-dcvax-l-glioblastoma-liau-2023",
    name: "DCVax-L autologous dendritic cell vaccination versus external controls in newly diagnosed and recurrent glioblastoma (NCT00045968)",
    authors: "Liau LM, Ashkan K, Brem S, et al.",
    journal: "JAMA Oncology",
    paperType: "nonrandomized-trial",
    studyRole: "primary-report",
    trials: ["nct00045968"],
    cancers: ["glioblastoma"],
    drugs: ["dcvax-l", "temozolomide"],
    participants: 331,
    sampleFlow: [
      { stage: "Planned target enrolment in SAP/registry for original PFS endpoint", n: 348 },
      { stage: "Actually enrolled and randomised 2:1 (232 DCVax-L, 99 placebo)", n: 331 },
      { stage: "Newly diagnosed GBM DCVax-L cohort compared with 1,366 external controls", n: 232 },
      { stage: "Placebo patients who crossed over to DCVax-L at recurrence (rGBM cohort vs 640 external controls)", n: 64 },
    ],
    tldr: "Originally a randomised phase 3 trial of DCVax-L plus temozolomide versus placebo, this study changed its primary endpoint from progression-free to overall survival after crossover depleted the placebo arm and compared DCVax-L patients with external controls from other trials rather than with concurrent randomised placebo patients.",
    summary:
      "NCT00045968 enrolled 331 patients with newly diagnosed glioblastoma at 94 sites in four countries between August 2007 and November 2015 (versus 348 estimated planned participants in the original progression-free survival sample-size calculation on ClinicalTrials.gov and in Supplement 1), randomised 2:1 to DCVax-L (232) or placebo (99) alongside standard temozolomide after surgery and chemoradiotherapy. Because 64 of 99 placebo patients crossed over to DCVax-L upon recurrence and because distinguishing progression from pseudoprogression proved difficult, the Statistical Analysis Plan changed the primary endpoint from progression-free survival to overall survival compared against contemporaneous external control populations reconstructed from digitized Kaplan-Meier curves of other trials (1,366 patients from five trials for newly diagnosed disease; 640 patients from ten trials for recurrent disease). Within-trial randomised overall survival versus placebo is not reported; within-trial randomised progression-free survival showed no statistically significant difference between DCVax-L and placebo.",
    findings: [
      "Against external controls (non-randomised comparison), median overall survival from randomisation in 232 newly diagnosed glioblastoma patients given DCVax-L was 19.3 months (95% CI 17.5 to 21.3; 22.4 months from surgery) versus 16.5 months (95% CI 16.0 to 17.5) in 1,366 external controls (HR 0.80, printed 98% CI 0.00 to 0.94 in Abstract and Figure 2A, one-sided log-rank p = 0.002); 48-month and 60-month survival were 15.7% versus 9.9% and 13.0% versus 5.7%.",
      "Among 64 placebo-arm patients who crossed over to DCVax-L at recurrence, median overall survival from relapse was 13.2 months (95% CI 9.7 to 16.8) versus 7.8 months (95% CI 7.2 to 8.2) in 640 recurrent external controls (HR 0.58, printed 98% CI 0.00 to 0.76 in Abstract, one-sided p < 0.001); 24-month and 30-month survival were 20.7% versus 9.6% and 11.1% versus 5.1%.",
      "In the original within-trial randomised comparison (232 DCVax-L versus 99 placebo), median progression-free survival was 6.2 months (95% CI 5.7 to 7.4) with DCVax-L versus 7.6 months (95% CI 5.6 to 10.9) with placebo (p = 0.47; more than half of 494 suspected progression scans required adjudication). Across 2,151 DCVax-L doses administered, five serious adverse events were judged at least possibly treatment-related.",
    ],
    whatItMeans:
      "Because survival comparisons rely on external controls from other trials after an endpoint change and post-recurrence crossover rather than on the randomised placebo arm, these figures cannot establish a causal survival benefit of DCVax-L; within-trial randomised progression-free survival did not favour DCVax-L.",
    caveats: [
      "The primary and secondary overall survival comparisons are non-randomised comparisons against external control populations reconstructed from published Kaplan-Meier curves of other trials, without patient-level external control data; the original primary endpoint (progression-free survival) was changed while the trial was underway and within-trial randomised overall survival versus placebo is not reported.",
      "Two published JAMA Oncology comments (Mandel and de Groot, PMID 37200018; Rahman, Ventz, and Trippa, PMID 37200026) highlight selection differences between DCVax-L (gross/near-total resection and exclusion of early progressors after chemoradiation) and external control trials, unverified analytic assumptions for confidence-interval coverage, and lack of public code and data.",
      "Print discrepancies on confidence-interval level: the Abstract and Figure 2A print 98% CI (0.00 to 0.94) for newly diagnosed overall survival and the Abstract prints 98% CI (0.00 to 0.76) for recurrent overall survival and 98% CI (0.55 to 1.00) for MGMT-methylated disease, whereas the Results text prints 95% CI for the newly diagnosed and MGMT-methylated bounds and no level for recurrent disease (and Figure 2B prints 95% CI for subgroups). The remaining five subgroup hazard ratios appear only in Figure 2B and Supplement 2 eFigure 1 images, including 0.93 (95% CI 0.75 to 1.14) for unmethylated MGMT.",
      "Late survival percentages rest on few people. Figure 2A shows 62, 7 and 0 external controls at risk at 36, 48 and 60 months, and the paper itself cautions about small numbers at the late time points. Figure 3 shows 13 patients at risk in each group at 24 months for recurrent disease.",
    ],
  },
  {
    ...sources("36395435", "PMC9928683", "10.1200/JCO.22.00510", "NCT03734016", 2023, "parent-trial"),
    kind: "paper",
    id: "paper-alpine-interim-hillmen-jco-2023",
    name: "ALPINE preplanned interim analysis of zanubrutinib versus ibrutinib in the first 415 patients with relapsed or refractory CLL/SLL",
    authors: "Hillmen P, Eichhorst B, Brown JR, et al.",
    journal: "Journal of Clinical Oncology",
    paperType: "rct",
    studyRole: "primary-report",
    trials: ["alpine"],
    cancers: ["cll", "cll-relapsed"],
    drugs: ["zanubrutinib", "ibrutinib"],
    participants: 415,
    analysisTiming: {
      dataCutoff: "2020-12-31",
      medianFollowUpMonths: 15.3,
      spread: { type: "range", lower: 0.1, upper: 26.0 },
      population: "First 415 randomised patients (interim analysis)",
    },
    sampleFlow: [
      { stage: "Screened by randomisation of 415th patient", n: 491 },
      { stage: "Enrolled in full global ALPINE trial", n: 652 },
      { stage: "First 415 randomised patients included in interim efficacy set (207 zanubrutinib, 208 ibrutinib)", n: 415 },
      { stage: "Interim safety analysis set (204 zanubrutinib, 207 ibrutinib)", n: 411 },
    ],
    tldr: "In the preplanned interim analysis of the first 415 of 652 patients in the open-label ALPINE trial, zanubrutinib achieved a higher investigator-assessed overall response rate (78.3% versus 62.5%) and less atrial fibrillation or flutter (2.5% versus 10.1%) than ibrutinib; later reports of all 652 patients supersede these interim estimates.",
    summary:
      "This preplanned interim analysis of the global, open-label phase 3 ALPINE trial (NCT03734016) evaluated the first 415 of 652 enrolled patients with relapsed or refractory chronic lymphocytic leukaemia or small lymphocytic lymphoma randomised 1:1 to zanubrutinib (207) or ibrutinib (208), with 204 and 207 patients treated in the safety analysis set. At the 31 December 2020 data cut-off (median follow-up 15.3 months, range 0.1 to 26.0), the primary endpoint was investigator-assessed overall response rate (complete or partial response, excluding partial response with lymphocytosis). Later reports of all 652 patients at 29.6 months (NEJM 2023) and 42.5 months (Blood 2024) supersede these interim cuts for overall efficacy and cardiac safety.",
    findings: [
      "Among the first 415 randomised patients, investigator-assessed overall response rate (primary endpoint) was 78.3% (95% CI 72.0% to 83.7%) with zanubrutinib versus 62.5% (95% CI 55.5% to 69.1%) with ibrutinib (two-sided superiority p < 0.001; blinded independent central review 76.3% versus 64.4%, non-inferiority p < 0.001, superiority p = 0.0121 vs two-sided alpha 0.0099). Investigator-assessed response was 80.5% versus 50.0% in del(17p)/TP53 and 83.6% versus 69.1% in del(11q).",
      "In this immature early look at the first 415 patients, 12-month investigator-assessed progression-free survival was 94.9% versus 84.0% (21 versus 44 events; descriptive HR 0.40, 95% CI 0.23 to 0.69), and 12-month overall survival was 97.0% versus 92.7% (HR 0.54, 95% CI 0.25 to 1.16).",
      "In the 411-patient interim safety set, atrial fibrillation or flutter was lower with zanubrutinib (2.5% versus 10.1%, two-sided p = 0.001), overall cardiac disorders were 13.7% versus 25.1%, adverse events leading to discontinuation were 7.8% versus 13.0%, fatal adverse events occurred in 8 versus 12 patients, and grade 3 or higher adverse events occurred in 55.9% versus 51.2% (grade 3 or higher neutropenia 18.6% versus 15.0%).",
    ],
    whatItMeans:
      "This interim cut of the first 415 patients established the primary response-rate and atrial-fibrillation findings of ALPINE, but its progression-free survival, overall survival and cardiac counts are early interim cuts superseded by the 2023 and 2024 full-population reports of all 652 patients.",
    caveats: [
      "This interim report analyses only the first 415 of 652 enrolled patients at a short median follow-up of 15.3 months; progression-free survival (65 events total) and overall survival (7.2% died) are immature and superseded by the later 652-patient final and extended analyses.",
      "ALPINE was open-label, and investigator-assessed overall response rate excluded partial response with lymphocytosis; blinded independent central review met non-inferiority but not superiority at the interim alpha boundary (p = 0.0121 against two-sided alpha 0.0099).",
      "The axes of Figure 3 count investigator-assessed progression-free survival and overall survival from random assignment. The report gives no starting point for progression-free survival by independent review. Tables 1, 2 and 3 in PMC XML are image-only graphics; all stored quotes come from verified article text after checking the published table images (no numeric discrepancies were found between text and table images).",
    ],
  },
  {
    ...sources("36401133", "PMC10024660", "10.1007/s10388-022-00970-1", "NCT03143153", 2023, "parent-trial"),
    kind: "paper",
    id: "paper-checkmate-648-japan-kato-2023",
    name: "CheckMate 648 Japanese subgroup analysis of first-line nivolumab plus ipilimumab or nivolumab plus chemotherapy versus chemotherapy in advanced ESCC",
    authors: "Kato K, Doki Y, Ogata T, et al.",
    journal: "Esophagus",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["checkmate-648"],
    cancers: ["esophageal", "oesophageal-squamous-cell-carcinoma"],
    drugs: ["nivolumab", "ipilimumab", "fluorouracil", "cisplatin"],
    participants: 394,
    analysisTiming: { dataCutoff: "2021-01-18" },
    sampleFlow: [
      { stage: "Randomised in global CheckMate 648", n: 970 },
      { stage: "Japanese subpopulation randomised (131 NIVO+IPI, 126 NIVO+Chemo, 137 Chemo)", n: 394 },
      { stage: "Japanese patients with tumour-cell PD-L1 >= 1% (66 NIVO+IPI, 62 NIVO+Chemo, 65 Chemo)", n: 193 },
      { stage: "Japanese safety population receiving >= 1 dose (130 NIVO+IPI, 121 NIVO+Chemo, 135 Chemo)", n: 386 },
    ],
    tldr: "In a descriptive analysis of 394 Japanese patients from CheckMate 648, both nivolumab plus ipilimumab and nivolumab plus chemotherapy had numerically longer overall survival than chemotherapy alone in PD-L1 >= 1% and all randomised Japanese patients, with no statistical comparison between the two nivolumab regimens and early crossing of the nivolumab plus ipilimumab survival curves.",
    summary:
      "This descriptive regional subgroup analysis evaluated 394 of 970 patients enrolled at Japanese sites in the open-label phase 3 CheckMate 648 trial (NCT03143153) of first-line nivolumab plus ipilimumab (131), nivolumab plus fluorouracil and cisplatin (126), or chemotherapy alone (137) for unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma (data cut-off 18 January 2021). Tumour-cell PD-L1 expression was >= 1% in 66, 62 and 65 patients across the three arms. The two nivolumab regimens were each compared descriptively with chemotherapy using unstratified Cox models and were not compared with each other.",
    findings: [
      "In Japanese patients with tumour-cell PD-L1 >= 1% (66, 62 and 65), median overall survival was 20.2 months with nivolumab plus ipilimumab (HR 0.46, 95% CI 0.30 to 0.71; 12-month OS 70% versus 36%) and 17.3 months with nivolumab plus chemotherapy (HR 0.53, 95% CI 0.35 to 0.82; 12-month OS 64% versus 36%) versus 9.0 months with chemotherapy; BICR objective response was 43.9% (29 of 66) and 64.5% (40 of 62) versus 16.9% (11 of 65).",
      "In all randomised Japanese patients (131, 126 and 137), median overall survival was 17.6 months with nivolumab plus ipilimumab (HR 0.68, 95% CI 0.51 to 0.92; 12-month OS 63% versus 47%) and 15.5 months with nivolumab plus chemotherapy (HR 0.73, 95% CI 0.54 to 0.99; 12-month OS 61% versus 47%) versus 11.0 months with chemotherapy; in PD-L1 < 1%, overall survival hazard ratios were 1.01 (95% CI 0.66 to 1.54) and 0.99 (95% CI 0.65 to 1.51).",
      "Among treated Japanese patients (130, 121 and 135), grade 3 to 4 treatment-related adverse events occurred in 48 (36.9%), 59 (48.8%) and 49 (36.3%), serious treatment-related adverse events in 55 (42.3%), 25 (20.7%) and 16 (11.9%), discontinuation for treatment-related adverse events in 32 (24.6%), 44 (36.4%) and 32 (23.7%), and treatment-related deaths in 1 (0.8%), 2 (1.7%) and 0.",
    ],
    whatItMeans:
      "Outcomes in Japanese patients were consistent with the global CheckMate 648 trial, with numerically longer survival mainly in tumour-cell PD-L1 >= 1% disease, but this descriptive subgroup cannot compare nivolumab plus ipilimumab against nivolumab plus chemotherapy and shows early crossing of survival curves with nivolumab plus ipilimumab.",
    caveats: [
      "All analyses of this 394-patient regional subgroup were descriptive with unstratified hazard ratios and no formal hypothesis testing, and the trial was open-label and not designed to compare nivolumab plus ipilimumab with nivolumab plus chemotherapy.",
      "Visual inspection of Figure 1 shows early crossing of the Kaplan-Meier overall survival and progression-free survival curves for nivolumab plus ipilimumab, which dip below chemotherapy during the first several months before separating later (non-proportional hazards). Subsequent immune checkpoint inhibitor therapy was higher in the chemotherapy arm (26.3% versus 9.2% and 9.5%).",
      "Survival clock-start definitions and Japanese median follow-up duration are not explicitly stated in this report. In Supplement Table S3 (PD-L1 < 1%), the chemotherapy denominator is 72 versus 71 < 1% plus 1 indeterminate in Table 1, while Online Resources 4, 6 and 7 are image-only PDFs (main figures are quoted from verified article text).",
    ],
  },
];
