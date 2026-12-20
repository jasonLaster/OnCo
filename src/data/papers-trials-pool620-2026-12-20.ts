import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trials: string[], ncts: string[], year: number) {
  return {
    kind: "paper", id, pmid, doi, asOf, year, trials,
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), ...ncts.map(registry), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: ncts.map(nct => ({ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, statedIn: "multiple" })),
  } satisfies Partial<PaperInput>;
}

export const papersPool620: PaperInput[] = [
  {
    ...report("paper-paola-1-shallowhrdv2-2023", "37945748", "PMC10673712", "10.1038/s41388-023-02839-8", ["paola-1"], ["NCT02477644"], 2023),
    name: "PAOLA-1 validation of shallowHRDv2 whole-genome sequencing for homologous recombination deficiency testing",
    journal: "Oncogene", authors: "Callens C, Rodrigues M, Briaux A, et al.",
    paperType: "rct", studyRole: "biomarker-substudy", participants: 449,
    cancers: ["ovarian"], drugs: ["olaparib", "bevacizumab"],
    analysisTiming: { medianFollowUpMonths: 63, population: "PAOLA-1 449-sample biomarker cohort" },
    tldr: "In 449 tumour samples from the PAOLA-1 ovarian cancer trial, the academic shallowHRDv2 sequencing assay agreed with MyChoice in 94% of conclusive cases with fewer failed tests (3% versus 11%) and identified patients with prolonged progression-free survival on olaparib plus bevacizumab.",
    summary: "This European HRD ENGOT initiative biomarker substudy evaluated shallowHRDv2, an academic shallow whole-genome sequencing assay, against Myriad MyChoice CDx Plus on 449 formalin-fixed paraffin-embedded tumour DNA samples from the PAOLA-1/ENGOT-ov25 phase 3 trial, alongside two routine clinical cohorts (109 Institut Curie samples and 31 Poitiers Hospital samples). Clinical validity was assessed by progression-free survival and overall survival with olaparib plus bevacizumab versus placebo plus bevacizumab at a median follow-up of 63 months.",
    findings: [
      "Among 394 PAOLA-1 samples conclusive on both tests, overall concordance between shallowHRDv2 and MyChoice was 94% (369 of 394; positive agreement 95% [196 of 206], negative agreement 92% [173 of 188], Cohen's kappa 0.73). Non-contributive test rates were 3% (15 of 449) with shallowHRDv2 versus 11% (51 of 449) with MyChoice.",
      "In PAOLA-1 patients classified as homologous recombination deficient by shallowHRDv2 (regardless of BRCA1/2 status), median progression-free survival was 65.7 versus 20.3 months (hazard ratio 0.36, 95% confidence interval 0.24 to 0.53; p < 0.0001) and median overall survival was 75.2 versus 66.4 months (hazard ratio 0.49, 95% confidence interval 0.31 to 0.80; p = 0.0014).",
      "In BRCA1/2 wild-type tumours classified as homologous recombination deficient by shallowHRDv2, median progression-free survival was 40.8 versus 19.5 months (hazard ratio 0.45, 95% confidence interval 0.26 to 0.76; p = 0.0007) and overall survival hazard ratio was 0.63 (95% confidence interval 0.33 to 1.19; p = 0.1624); in BRCA1/2 wild-type proficient tumours, overall survival hazard ratio was 1.12 (95% confidence interval 0.78 to 1.61; p = 0.55).",
    ],
    whatItMeans: "ShallowHRDv2 showed high analytical agreement with MyChoice, fewer inconclusive results, and comparable ability to separate PAOLA-1 patients who benefited from maintenance olaparib plus bevacizumab, including patients whose MyChoice test was non-contributive.",
    caveats: [
      "This biomarker substudy analysed 449 of 806 PAOLA-1 patients selected by DNA availability rather than the full intention-to-treat population, and subgroup sample sizes for the survival curves are not printed in the Results prose.",
      "The Results text prints a median follow-up of 63 months with an interquartile range of 28.5 to 62.3 months, where the printed upper quartile is slightly lower than the printed median.",
      "All patients in PAOLA-1 received first-line bevacizumab alongside platinum-taxane chemotherapy, so predictive performance for PARP inhibitor monotherapy was not directly tested.",
    ],
  },
  {
    ...report("paper-gmmg-hd6-hd7-pbsc-collection-2023", "37990162", "PMC10664363", "10.1186/s12885-023-11507-9", ["gmmg-hd6", "gmmg-hd7"], ["NCT02495922", "NCT03617731"], 2023),
    name: "Stem cell collection after RVd plus elotuzumab or isatuximab induction in newly diagnosed multiple myeloma (GMMG-HD6 and GMMG-HD7 single-centre analysis)",
    journal: "BMC Cancer", authors: "Kauer J, Freundt EP, Schmitt A, et al.",
    paperType: "observational", studyRole: "secondary-analysis", participants: 179,
    cancers: ["multiple-myeloma"], drugs: ["lenalidomide", "bortezomib", "dexamethasone", "elotuzumab", "isatuximab"],
    tldr: "In 179 newly diagnosed multiple myeloma patients treated at one centre within the GMMG-HD6 and GMMG-HD7 trials, stem cell collection failure was rare (3 of 179, 2%) with zero failures after isatuximab-RVd or elotuzumab-RVd, though plerixafor rescue use was numerically higher after isatuximab-RVd (34% versus 16%).",
    summary: "This single-centre retrospective analysis at University Hospital Heidelberg evaluated peripheral blood stem cell mobilization and collection in 179 transplant-eligible patients with newly diagnosed multiple myeloma treated within two phase 3 trials: GMMG-HD6 (four 21-day cycles of RVd [n = 51] or elotuzumab-RVd [n = 49]) and GMMG-HD7 (six 21-day cycles of RVd [n = 44] or isatuximab-RVd [n = 35]). No study-specific intervention was performed during mobilization and collection.",
    findings: [
      "Overall collection failure (inability to collect three sufficient transplants exceeding 2 x 10^6 CD34+ cells/kg) occurred in 3 of 179 patients (2%): 2 of 44 (5%) after six cycles of RVd, 1 of 51 (2%) after four cycles of RVd, and 0 patients after isatuximab-RVd (0 of 35) or elotuzumab-RVd (0 of 49; p = 0.301).",
      "Mean overall CD34+ cell yields did not differ significantly in pairwise comparisons: 9.7 versus 10.5 x 10^6/kg for six versus four cycles of RVd (p = 0.331), 8.8 versus 9.7 x 10^6/kg for isatuximab-RVd versus six cycles of RVd (p = 0.801), and 10.9 versus 10.5 x 10^6/kg for elotuzumab-RVd versus four cycles of RVd (p = 0.915).",
      "Plerixafor rescue mobilization was used in 12 of 35 (34%) patients after isatuximab-RVd versus 7 of 44 (16%) after six cycles of RVd (p = 0.176), 4 of 51 (8%) after four cycles of RVd, and 2 of 49 (4%) after elotuzumab-RVd. In multivariable logistic regression, isatuximab-RVd lowered the odds of exceptionally high overall yields of at least 10 x 10^6/kg (odds ratio 0.17, 95% confidence interval 0.05 to 0.51; p = 0.002).",
    ],
    whatItMeans: "Autologous stem cell collection remained feasible without collection failures after six cycles of isatuximab-RVd or four cycles of elotuzumab-RVd, although clinicians should anticipate higher plerixafor rescue use and slightly lower high-yield collections after isatuximab-containing induction.",
    caveats: [
      "This was a retrospective single-centre analysis combining non-randomised cross-trial groups from GMMG-HD6 (2015 onwards) and GMMG-HD7 (2018 onwards) with no study-specific mobilization protocol.",
      "G-CSF mobilization dosing differed sharply between trials: 5 ug/kg/day was used in 90% to 98% of GMMG-HD6 patients versus 10 ug/kg/day in 98% to 100% of GMMG-HD7 patients (p < 0.001), confounding comparisons of cycle duration and quadruplet regimens.",
      "The paper does not report progression-free or overall survival outcomes.",
    ],
  },
  {
    ...report("paper-bojesen-prehabilitation-crc-2023", "38060453", "PMC10702628", "10.1093/bjsopen/zrad134", ["fit-for-surgery-crc"], ["NCT04167436"], 2023),
    name: "Fit for Surgery: preoperative multimodal prehabilitation before elective colorectal cancer surgery in WHO performance status I or II patients",
    journal: "BJS Open", authors: "Bojesen RD, Dalton SO, Skou ST, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 40,
    cancers: ["colorectal"],
    tldr: "In a small randomised trial of 40 patients (36 analysed) with WHO performance status I or II undergoing elective colorectal cancer surgery, four weeks of multimodal prehabilitation improved early Quality of Recovery-15 scores by 21.9 points over the first three postoperative days, with no significant difference in complications or hospital stay.",
    summary: "This Danish multicentre randomised clinical trial (NCT04167436) assigned 40 patients (mean age 79 years; WHO performance status I or II) scheduled for elective curative colorectal cancer surgery to four weeks of supervised multimodal prehabilitation (physical training, nutritional support and medical optimisation) or standard of care. Thirty-six patients (16 intervention, 20 control) underwent surgery and were analysed for the primary outcome of Quality of Recovery-15 score over the first three postoperative days.",
    findings: [
      "Across the first three postoperative days in a generalised linear mixed model, multimodal prehabilitation improved Quality of Recovery-15 scores by 21.9 points (95% confidence interval 4.50 to 39.31) compared with control, exceeding the minimal clinically relevant difference of 8 points (day 1: +19 [1 to 37]; day 2: +28 [7 to 48]; day 3: +21 [0.2 to 43]).",
      "Secondary postoperative outcomes did not differ significantly between groups: Clavien-Dindo grade 3a or higher complications occurred in 5 of 16 (31%) intervention versus 4 of 20 (20%) control patients (p = 0.470), median Comprehensive Complication Index was 14.4 versus 14.8 (p = 0.681), median hospital stay was 4 versus 4 days (p = 0.975), and median days alive and out of hospital at 30 days was 25 versus 26 days (p = 0.557).",
      "Six patients (3 intervention, 3 control) had a preoperative serious adverse event, none attributed to prehabilitation.",
    ],
    whatItMeans: "Four weeks of multimodal prehabilitation improved immediate patient-reported postoperative recovery in older, lower-performance-status colorectal cancer surgical patients, though this small trial was not powered to detect differences in surgical complications or survival.",
    caveats: [
      "The trial closed early after 40 patients (original target 48) following three COVID-19 pandemic pauses and permanent closure of one participating site; 4 randomised patients were excluded after randomisation (modified analysis of 36 patients).",
      "There was a baseline sex imbalance (11 of 16 male in the intervention group versus 6 of 20 in control, p = 0.043), and only 17 of 36 patients completed planned four-week postoperative functional testing.",
      "The trial was small and did not report long-term cancer recurrence or overall survival.",
    ],
  },
  {
    ...report("paper-efbemalenograstim-alfa-gc627-04-2023", "38103088", "PMC10725375", "10.1007/s00520-023-08176-6", ["nct02872103"], ["NCT02872103"], 2023),
    name: "Efbemalenograstim alfa versus placebo for reducing febrile neutropenia in breast cancer patients receiving docetaxel and doxorubicin chemotherapy (GC-627-04)",
    journal: "Supportive Care in Cancer", authors: "Glaspy J, Bondarenko I, Burdaeva O, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 122,
    cancers: ["breast-cancer"], drugs: ["efbemalenograstim-alfa", "docetaxel", "doxorubicin"],
    tldr: "In a phase 3 double-blind trial of 122 breast cancer patients receiving docetaxel plus doxorubicin, a single 20 mg dose of efbemalenograstim alfa shortened Cycle 1 severe neutropenia from 3.9 to 1.3 days (imputed difference 2.9 days) and lowered Cycle 1 febrile neutropenia from 25.6% to 4.8%.",
    summary: "This international, double-blind, placebo-controlled phase 3 trial (NCT02872103, GC-627-04) randomised 122 patients with stage II to IV breast cancer receiving up to four cycles of docetaxel 75 mg/m^2 plus doxorubicin 60 mg/m^2 chemotherapy (2:1) to a single 20 mg subcutaneous dose of efbemalenograstim alfa (n = 83) or placebo (n = 39) on day 2 of Cycle 1. All 121 continuing patients received open-label efbemalenograstim alfa in Cycles 2, 3 and 4.",
    findings: [
      "For the primary endpoint, mean duration of severe (grade 4) neutropenia in Cycle 1 was 1.3 days (SD 1.19) with efbemalenograstim alfa versus 3.9 days (SD 1.44) with placebo without multiple imputation; the multiple-imputation mean difference was 2.9 days (SE 0.28; 95% confidence interval 2.3 to 3.4; p < 0.0001).",
      "In Cycle 1 key secondary analyses, febrile neutropenia occurred in 4 of 83 (4.8%) versus 10 of 39 (25.6%) patients (difference 20.8%, 95% CI 1.8% to 38.8%; Fisher p = 0.0016 at fallback alpha = 0.04). Infection occurred in 2 of 83 (2.4%) versus 3 of 39 (7.7%; p = 0.3258 at alpha = 0.045). Antibiotic use (10.8% versus 33.3%; p = 0.0047 at alpha = 0.003), post-hoc intravenous antibiotic use (3.6% versus 17.9%; p = 0.0119 at alpha = 0.001) and severe neutropenia incidence (69.9% versus 94.9%; p = 0.0019 at alpha = 0.001) had printed p values above their tested fallback alpha thresholds.",
      "In Cycle 1, any adverse event occurred in 74 of 83 (89.2%) versus 36 of 39 (92.3%) patients, and bone pain occurred in 6 of 83 (7.2%) versus 4 of 39 (10.3%), all mild to moderate. Across all four cycles (when all 121 continuing patients received efbemalenograstim alfa in Cycles 2 to 4), 17 serious adverse events occurred in 15 of 122 (12.3%) subjects, and no neutralising antibodies were detected.",
    ],
    whatItMeans: "Efbemalenograstim alfa reduced Cycle 1 severe neutropenia duration and febrile neutropenia compared with placebo in patients receiving myelosuppressive docetaxel-doxorubicin chemotherapy; comparative efficacy against pegfilgrastim was evaluated in separate active-controlled trials.",
    caveats: [
      "Placebo control was limited to Cycle 1 only; all 121 continuing subjects from both randomised arms received efbemalenograstim alfa in Cycles 2, 3 and 4, so all-cycle safety and serious adverse event figures reflect exposure to efbemalenograstim alfa in both groups.",
      "Under the prespecified fallback multiplicity testing procedure, printed p values for Cycle 1 antibiotic use (p = 0.0047 vs alpha = 0.003), post-hoc intravenous antibiotic use (p = 0.0119 vs alpha = 0.001; 95% CI -4.8% to 32.8% crossing zero) and severe neutropenia incidence (p = 0.0019 vs alpha = 0.001) exceeded their tested alpha thresholds.",
      "Enrolled patients were predominantly White (121 of 122, 99.2%) and recruited largely in Ukraine (55.7%) and Russia (39.3%).",
    ],
  },
];

function trial(id: string, nct: string, pmcid: string, paper: string) {
  return {
    id, nct, kind: "trial", phase: "3", status: "completed", asOf, keyPapers: [paper],
    links: [registry(nct), article(pmcid)],
  } satisfies Partial<TrialInput>;
}

export const trialsPool620: TrialInput[] = [
  {
    ...trial("gmmg-hd6", "NCT02495922", "PMC10664363", "paper-gmmg-hd6-hd7-pbsc-collection-2023"),
    name: "GMMG-HD6", sponsor: "University Hospital Heidelberg (GMMG)", enrolled: 564,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov NCT02495922 records 564 participants; the single-centre BMC Cancer 2023 mobilization substudy analysed 100 GMMG-HD6 patients treated at Heidelberg.",
    drugs: ["elotuzumab", "lenalidomide", "bortezomib", "dexamethasone"], cancers: ["multiple-myeloma"],
    setting: "Newly diagnosed transplant-eligible multiple myeloma: elotuzumab added to RVd induction/consolidation and lenalidomide maintenance",
    tldr: "A German phase 3 trial evaluating the addition of elotuzumab to bortezomib, lenalidomide and dexamethasone induction and consolidation in transplant-eligible newly diagnosed multiple myeloma.",
    summary: "GMMG-HD6 (NCT02495922) is a phase 3 randomised trial in transplant-eligible newly diagnosed multiple myeloma comparing four cycles of RVd induction with or without elotuzumab, followed by autologous stem cell transplantation, consolidation and maintenance. A single-centre Heidelberg substudy (n = 100 from GMMG-HD6) reported feasible stem cell mobilization with zero collection failures in the elotuzumab-RVd group.",
    result: "In the Heidelberg mobilization substudy (n = 100 from GMMG-HD6), mean overall CD34+ yield was 10.9 versus 10.5 x 10^6/kg for elotuzumab-RVd versus RVd (p = 0.915) with zero collection failures on elotuzumab-RVd.",
  },
  {
    ...trial("gmmg-hd7", "NCT03617731", "PMC10664363", "paper-gmmg-hd6-hd7-pbsc-collection-2023"),
    name: "GMMG-HD7", status: "active", sponsor: "University Hospital Heidelberg (GMMG)", enrolled: 662,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov NCT03617731 records 662 participants; the single-centre BMC Cancer 2023 mobilization substudy analysed 79 GMMG-HD7 patients treated at Heidelberg.",
    drugs: ["isatuximab", "lenalidomide", "bortezomib", "dexamethasone"], cancers: ["multiple-myeloma"],
    setting: "Newly diagnosed transplant-eligible multiple myeloma: isatuximab added to six-cycle RVd induction and lenalidomide maintenance",
    tldr: "A German phase 3 trial evaluating the addition of isatuximab to lenalidomide, bortezomib and dexamethasone induction in transplant-eligible newly diagnosed multiple myeloma.",
    summary: "GMMG-HD7 (NCT03617731) is a phase 3 randomised trial in transplant-eligible newly diagnosed multiple myeloma comparing six 21-day cycles of RVd induction with or without isatuximab before autologous stem cell transplantation and maintenance. A single-centre Heidelberg substudy (n = 79 from GMMG-HD7) found stem cell collection feasible without failures after isatuximab-RVd, with numerically higher plerixafor rescue use.",
    result: "In the Heidelberg mobilization substudy (n = 79 from GMMG-HD7), mean overall CD34+ yield was 8.8 versus 9.7 x 10^6/kg for isatuximab-RVd versus RVd (p = 0.801) with zero collection failures on isatuximab-RVd and plerixafor use in 34% versus 16% (p = 0.176).",
  },
  {
    ...trial("fit-for-surgery-crc", "NCT04167436", "PMC10702628", "paper-bojesen-prehabilitation-crc-2023"),
    name: "Fit for Surgery (NCT04167436)", sponsor: "Zealand University Hospital", enrolled: 40,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov NCT04167436 lists an original target of 48 participants; the BJS Open 2023 publication reports early closure at 40 randomised patients (36 analysed) due to COVID-19 closures.",
    cancers: ["colorectal"],
    setting: "Elective curative colorectal cancer surgery in WHO performance status I or II patients: four-week multimodal prehabilitation versus standard of care",
    tldr: "A randomised trial showing that four weeks of multimodal prehabilitation improved immediate Quality of Recovery-15 scores in older, lower-performance-status colorectal cancer surgical patients.",
    summary: "Fit for Surgery (NCT04167436) randomised 40 patients with colorectal cancer and WHO performance status I or II scheduled for elective curative surgery to four weeks of supervised multimodal prehabilitation (exercise, nutrition and medical optimisation) or standard of care. Thirty-six patients were analysed for the primary outcome of Quality of Recovery-15 score across the first three postoperative days.",
    result: "Multimodal prehabilitation improved Quality of Recovery-15 scores by 21.9 points (95% CI 4.50 to 39.31) across the first three postoperative days, with no significant difference in Clavien-Dindo grade 3a or higher complications (31% versus 20%, p = 0.470).",
  },
];
