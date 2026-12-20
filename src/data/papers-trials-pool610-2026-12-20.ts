import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trial: string, nct: string, year: number) {
  return {
    kind: "paper", id, pmid, doi, asOf, year, trials: [trial],
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), registry(nct), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, statedIn: "multiple" }],
  } satisfies Partial<PaperInput>;
}

export const papersPool610: PaperInput[] = [
  {
    ...report("paper-wang-3jecrog-p01-s1-sib-rt-escc-2023", "37195667", "PMC10193185", "10.1001/jamanetworkopen.2023.12625", "trial-3jecrog-p01", "NCT02979691", 2023),
    name: "3JECROG P-01: S-1-based chemoradiotherapy versus radiotherapy alone in patients aged 70 years and older with oesophageal squamous cell carcinoma",
    journal: "JAMA Network Open", authors: "Wang X, Han W, Zhang W, Wang X, Ge X, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 330,
    cancers: ["esophageal", "oesophageal-squamous-cell-carcinoma"], drugs: ["tegafur-gimeracil-oteracil"],
    analysisTiming: { dataCutoff: "2022-03-22", medianFollowUpMonths: 42.9, population: "Surviving patients in the chemoradiotherapy plus consolidation arm (44.4 months in radiotherapy alone)" },
    tldr: "In this Chinese phase 3 trial of 330 adults aged 70 years and older with inoperable oesophageal squamous cell carcinoma, adding concurrent and consolidated oral S-1 to simultaneous integrated boost radiotherapy lengthened median overall survival from 20.1 to 28.1 months without a significant rise in severe toxicities overall.",
    summary: "3JECROG P-01 randomised 330 patients aged 70 years and older with inoperable clinical stage II to IV oesophageal squamous cell carcinoma across 10 Chinese centres to simultaneous integrated boost radiotherapy with concurrent and consolidated oral S-1 (n = 184) or radiotherapy alone (n = 146). Because 26.8% of chemoradiotherapy patients could not complete concurrent chemotherapy at 80% enrolment, the randomisation ratio was shifted from 1:1 to 4:3 mid-trial. The primary endpoint was overall survival in the intention-to-treat population.",
    findings: [
      "At data analysis on 22 March 2022, median overall survival in the intention-to-treat population (n = 330) was 28.1 months with S-1 chemoradiotherapy versus 20.1 months with radiotherapy alone (hazard ratio 0.73, 95% CI 0.56 to 0.96; log-rank P = 0.02); three-year overall survival was 46.2% versus 33.9%.",
      "Progression-free survival also favoured S-1 chemoradiotherapy (median 19.5 versus 11.1 months; hazard ratio 0.76, 95% CI 0.58 to 0.98; log-rank P = 0.04), as did local-regional recurrence-free survival (hazard ratio 0.75, 95% CI 0.57 to 0.97; log-rank P = 0.03).",
      "In the safety population (n = 318), grade 3 to 5 oesophagitis occurred in 21 of 176 (11.9%) versus 8 of 142 (5.6%; chi-square P = 0.05) and grade 5 treatment-related toxic effects occurred in 5 patients per arm.",
    ],
    whatItMeans: "Oral S-1 added to simultaneous integrated boost radiotherapy improved overall and progression-free survival compared with radiotherapy alone in older adults with inoperable oesophageal squamous cell carcinoma, offering an alternative when intravenous doublet chemotherapy is poorly tolerated.",
    caveats: [
      "The trial changed its randomisation ratio from 1:1 to 4:3 after 240 patients were enrolled because 26.8% of early chemoradiotherapy patients did not complete concurrent S-1; a weighted intention-to-treat sensitivity analysis gave a similar overall survival hazard ratio of 0.74 (95% CI 0.56 to 0.97; P = 0.03).",
      "Post hoc per-protocol analyses (hazard ratio 0.52 for overall survival and 0.56 for progression-free survival) select patients who completed planned therapy and overstate the intention-to-treat effect.",
      "Results prose and abstract report 4 patients with grade 5 pneumonitis in the radiotherapy-alone arm, whereas Table 2 prints 3 (2.1%) grade 5 pneumonitis events in that arm.",
      "For distant metastasis-free survival, Results prints hazard ratio 0.76 (95% CI 0.58 to 1.00) alongside log-rank P = 0.50, which appears inconsistent with the confidence interval and may be a misprint for 0.05.",
    ],
  },
  {
    ...report("paper-shitara-tags-prior-therapies-2023", "37213030", "PMC10374776", "10.1007/s00432-023-04813-z", "trial-tags", "NCT02500043", 2023),
    name: "TAGS: effects of prior therapies on outcomes with trifluridine/tipiracil in metastatic gastric or gastro-oesophageal junction cancer",
    journal: "Journal of Cancer Research and Clinical Oncology", authors: "Shitara K, George B, Taieb J, Sundar R, Fakih MG, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 507,
    cancers: ["gastric"], drugs: ["trifluridine-tipiracil"],
    analysisTiming: { dataCutoff: "2018-03-31" },
    tldr: "In this exploratory subgroup analysis of the phase 3 TAGS trial (507 patients with metastatic gastric or gastro-oesophageal junction cancer), trifluridine/tipiracil showed hazard ratios favouring survival and progression-free survival over placebo across prior ramucirumab, paclitaxel and irinotecan subgroups, with a stronger apparent effect in patients without prior irinotecan.",
    summary: "This secondary analysis of the randomised, double-blind phase 3 TAGS trial (N = 507) grouped patients with previously treated metastatic gastric or gastro-oesophageal junction cancer into seven overlapping prior-therapy subgroups (prior ramucirumab, no ramucirumab, paclitaxel without ramucirumab, ramucirumab plus paclitaxel, neither paclitaxel nor ramucirumab, prior irinotecan, and no irinotecan). Only the ramucirumab and no-ramucirumab subgroups were prespecified; the remaining five were post hoc, and no formal interaction tests or p values were calculated.",
    findings: [
      "Across all seven prior-therapy subgroups, overall survival hazard ratios for trifluridine/tipiracil versus placebo ranged from 0.47 to 0.88, with 0.88 (95% CI 0.67 to 1.16) in the prior irinotecan subgroup (n = 281) and 0.56 (95% CI 0.41 to 0.79) in the no prior irinotecan subgroup (n = 226).",
      "Progression-free survival hazard ratios were 0.67 (95% CI 0.52 to 0.87) with prior irinotecan and 0.49 (95% CI 0.36 to 0.67) without prior irinotecan; time to ECOG performance status of 2 or higher showed hazard ratios of 0.87 (95% CI 0.66 to 1.14) and 0.52 (95% CI 0.38 to 0.72), respectively.",
      "Grade 3 or higher adverse events of any cause in the trifluridine/tipiracil arm ranged from 76% to 83% across prior-therapy subgroups (versus 54% to 63% with placebo), and treatment discontinuations due to adverse events were 7% with prior ramucirumab versus 16% without prior ramucirumab.",
    ],
    whatItMeans: "Trifluridine/tipiracil remained active and had a broadly consistent safety profile regardless of prior ramucirumab, paclitaxel or irinotecan exposure in TAGS, although smaller apparent survival gains after prior irinotecan are exploratory and untested by formal interaction analysis.",
    caveats: [
      "Five of the seven prior-therapy subgroups (including irinotecan and paclitaxel strata) were post hoc, subgroups overlapped, and no interaction tests or p values were reported.",
      "Patients with prior ramucirumab or irinotecan had received more prior lines of therapy (four or more regimens were more common), which may confound cross-subgroup comparisons.",
      "Individual subgroup medians and hazard ratios for the non-irinotecan strata are plotted only in Figures 1 to 3 rather than printed in text or tables.",
    ],
  },
  {
    ...report("paper-xu-entinostat-exemestane-hrpos-bc-2023", "37250148", "PMC10213795", "10.1016/j.apsb.2023.02.001", "trial-nct03538171", "NCT03538171", 2023),
    name: "Entinostat plus exemestane in Chinese patients with hormone receptor-positive advanced breast cancer",
    journal: "Acta Pharmaceutica Sinica B", authors: "Xu B, Zhang Q, Hu X, Li Q, Sun T, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 354,
    cancers: ["breast-hr-positive", "breast-cancer"], drugs: ["exemestane"],
    analysisTiming: { dataCutoff: "2021-05-04", medianFollowUpMonths: 15.7, population: "Full analysis set (all 354 randomised patients)" },
    tldr: "In this Chinese phase 3 trial of 354 women with hormone receptor-positive, HER2-negative advanced breast cancer after prior endocrine therapy, adding entinostat to exemestane lengthened median progression-free survival from 3.72 to 6.32 months, with substantially higher rates of grade 3 or higher adverse events led by neutropenia.",
    summary: "This multicentre, double-blind, placebo-controlled phase 3 trial across 35 Chinese centres randomised 354 women (2:1) with hormone receptor-positive, HER2-negative advanced breast cancer progressing after at least one endocrine therapy to oral exemestane 25 mg daily plus either entinostat 5 mg weekly (n = 235) or placebo (n = 119). Only 6.5% of participants had previously received a CDK4/6 inhibitor. The primary endpoint was progression-free survival assessed by an independent radiographic committee.",
    findings: [
      "At median follow-up of 15.7 months (cut-off 4 May 2021), median independent-review progression-free survival was 6.32 months (95% CI 5.30 to 9.11) with entinostat plus exemestane versus 3.72 months (95% CI 1.91 to 5.49) with placebo plus exemestane (multivariate hazard ratio 0.76, 95% CI 0.58 to 0.98; univariate hazard ratio 0.73, 95% CI 0.56 to 0.95; permutation test P = 0.046).",
      "Overall survival data were immature with 71 deaths (30.2%) in the entinostat arm and 41 (34.5%) in the placebo arm; independent-review objective response rate was 15.7% versus 10.1% (P = 0.192).",
      "Grade 3 or higher adverse events occurred in 154 of 235 patients (65.5%) with entinostat versus 23 of 119 (19.3%) with placebo, driven by grade 3 or 4 treatment-related neutropenia (43.8% versus 0.8%), and 14.0% versus 5.0% discontinued entinostat or placebo for adverse events.",
    ],
    whatItMeans: "Entinostat plus exemestane met its primary progression-free survival endpoint in Chinese patients with hormone receptor-positive advanced breast cancer, contrasting with the negative North American E2112 trial, though overall survival remains immature and prior CDK4/6 inhibitor use was uncommon.",
    caveats: [
      "Only 23 of 354 patients (6.5%) had received a prior CDK4/6 inhibitor, limiting applicability to contemporary post-CDK4/6 inhibitor settings.",
      "Overall survival was immature at the 4 May 2021 cut-off, with no hazard ratio printed in the Results text.",
      "Subgroup hazard ratios are shown only in Figure 3 without printed interaction p values in the text.",
    ],
  },
  {
    ...report("paper-cartmel-walc-exercise-biomarkers-os-ovarian-2023", "37269192", "PMC10417064", "10.1002/cam4.6187", "trial-walc", "NCT02107066", 2023),
    name: "WALC: effects of a six-month exercise intervention on cancer-related blood biomarkers and survival in women with ovarian cancer",
    journal: "Cancer Medicine", authors: "Cartmel B, Li FY, Zhou Y, Gottlieb L, Lu L, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 144,
    cancers: ["ovarian"], drugs: [],
    analysisTiming: { dataCutoff: "2018-12-31", medianFollowUpMonths: 70.4, population: "Full WALC cohort exercise arm (68.9 months in attention-control arm)" },
    tldr: "In this secondary analysis of the WALC randomised trial in 144 women with ovarian cancer, a six-month aerobic exercise programme lowered serum insulin-like growth factor 1 and leptin compared with attention-control, but exploratory overall survival over nearly six years of follow-up did not differ between arms.",
    summary: "This secondary analysis of the Women's Activity and Lifestyle Study in Connecticut (WALC, NCT02107066) evaluated baseline to six-month changes in five prespecified circulating biomarkers (CA-125, C-reactive protein, insulin-like growth factor 1, insulin and leptin) and four exploratory biomarkers (adiponectin, interleukin-6, tumour necrosis factor alpha and vascular endothelial growth factor) in 104 of 144 randomised women who attended in-person clinic visits, alongside an exploratory overall survival analysis of all 144 participants through December 2018.",
    findings: [
      "In the biomarker subset (n = 104: 53 exercise, 51 attention-control), six-month exercise reduced serum insulin-like growth factor 1 (group difference -14.2 ng/mL, 95% CI -26.1 to -2.3; P = 0.02) and leptin (-8.9 ng/mL, 95% CI -16.5 to -1.4; P = 0.02), with no significant change in CA-125 (P = 0.54), C-reactive protein (P = 0.95) or insulin (P = 0.37); exploratory vascular endothelial growth factor increased (+57.3 pg/mL, 95% CI 17.5 to 97.1; P = 0.005).",
      "In exploratory overall survival analysis across all 144 randomised women (median follow-up 70.4 months exercise versus 68.9 months attention-control), 24 of 74 women (32.4%) in the exercise arm and 26 of 70 (37.1%) in the attention-control arm died, with no difference in overall survival (log-rank P = 0.99).",
      "In exploratory prognostic Cox models (n = 104), higher baseline interleukin-6 (adjusted hazard ratio 1.33, 95% CI 1.08 to 1.64) and baseline CA-125 (adjusted hazard ratio 1.001, 95% CI 1.001 to 1.003; P = 0.01) were associated with higher mortality.",
    ],
    whatItMeans: "Six months of home-based aerobic exercise altered metabolic biomarkers (insulin-like growth factor 1 and leptin) in ovarian cancer survivors, but WALC was not powered for mortality and showed no overall survival difference between arms.",
    caveats: [
      "Overall survival was an unplanned exploratory endpoint in a trial of 144 women across stages I to IV enrolled on average 1.6 years after diagnosis, so the trial was not powered to detect a survival effect.",
      "Only 104 of 144 randomised women attended in-person clinic visits for blood draws, and 86 (82.7%) provided six-month samples.",
      "Results prose prints P = 0.91 beside the death counts (24 of 74 versus 26 of 70), which does not reproduce from a two-sided 2x2 Fisher exact test (P = 0.60) or chi-square test (P = 0.55); the Kaplan-Meier log-rank test is P = 0.99.",
      "The trial did not report adverse event rates in this secondary biomarker and survival publication.",
    ],
  },
];

function trial(id: string, nct: string, pmcid: string, paper: string) {
  return {
    id, nct, kind: "trial", phase: "3", status: "completed", asOf, keyPapers: [paper],
    links: [registry(nct), article(pmcid)],
  } satisfies Partial<TrialInput>;
}

export const trialsPool610: TrialInput[] = [
  {
    ...trial("trial-3jecrog-p01", "NCT02979691", "PMC10193185", "paper-wang-3jecrog-p01-s1-sib-rt-escc-2023"),
    name: "3JECROG P-01", status: "positive", yearReported: 2023,
    sponsor: "Chinese Academy of Medical Sciences", enrolled: 330,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists an estimated enrolment of 350 under NCT02979691; the JAMA Network Open 2023 publication screened 339 and randomised 330 patients (184 CRTCT, 146 RT).",
    drugs: ["tegafur-gimeracil-oteracil"], cancers: ["esophageal", "oesophageal-squamous-cell-carcinoma"],
    setting: "Inoperable locally advanced clinical stage II to IV oesophageal squamous cell carcinoma in patients aged 70 years and older: simultaneous integrated boost radiotherapy with concurrent and consolidated oral S-1 versus radiotherapy alone",
    tldr: "A Chinese multicentre phase 3 trial showing that adding concurrent and consolidated oral S-1 to simultaneous integrated boost radiotherapy improved overall survival in adults aged 70 years and older with inoperable oesophageal squamous cell carcinoma.",
    summary: "3JECROG P-01 randomised 330 patients aged 70 years and older with inoperable clinical stage II to IV oesophageal squamous cell carcinoma across 10 centres in China to simultaneous integrated boost radiotherapy with concurrent and consolidated oral S-1 or radiotherapy alone. The primary endpoint was overall survival in the intention-to-treat population.",
    result: "Median overall survival was 28.1 versus 20.1 months (hazard ratio 0.73, 95% CI 0.56 to 0.96; log-rank P = 0.02) and median progression-free survival was 19.5 versus 11.1 months (hazard ratio 0.76, 95% CI 0.58 to 0.98; log-rank P = 0.04).",
  },
  {
    ...trial("trial-tags", "NCT02500043", "PMC10374776", "paper-shitara-tags-prior-therapies-2023"),
    name: "TAGS", status: "positive", yearReported: 2018,
    sponsor: "Taiho Oncology, Inc.", enrolled: 507,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov NCT02500043 and the prior-therapy subgroup report both record 507 randomised patients (337 trifluridine/tipiracil, 170 placebo) and 503 treated patients.",
    drugs: ["trifluridine-tipiracil"], cancers: ["gastric"],
    setting: "Metastatic gastric or gastro-oesophageal junction cancer after at least two prior chemotherapy regimens: trifluridine/tipiracil plus best supportive care versus placebo plus best supportive care",
    tldr: "A global double-blind phase 3 trial comparing trifluridine/tipiracil with placebo in previously treated metastatic gastric or gastro-oesophageal junction cancer.",
    summary: "TAGS randomised 507 patients (2:1) with metastatic gastric or gastro-oesophageal junction cancer after at least two prior chemotherapy regimens to oral trifluridine/tipiracil or placebo plus best supportive care. OnCo currently links the 2023 prior-therapy subgroup report examining efficacy and safety across prior ramucirumab, paclitaxel and irinotecan exposure.",
    result: "In the 2023 prior-therapy subgroup report, overall survival hazard ratios favoured trifluridine/tipiracil across all seven subgroups (0.47 to 0.88), including 0.88 (95% CI 0.67 to 1.16) with prior irinotecan and 0.56 (95% CI 0.41 to 0.79) without prior irinotecan.",
  },
  {
    ...trial("trial-nct03538171", "NCT03538171", "PMC10213795", "paper-xu-entinostat-exemestane-hrpos-bc-2023"),
    name: "NCT03538171 (Entinostat plus exemestane China phase 3)", status: "positive", yearReported: 2023,
    sponsor: "Taizhou EOC Pharma Co., Ltd.", enrolled: 354,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov NCT03538171 lists 375 actual participants with status UNKNOWN; the Acta Pharmaceutica Sinica B 2023 publication randomised and treated 354 patients (235 entinostat, 119 placebo).",
    drugs: ["exemestane"], cancers: ["breast-hr-positive", "breast-cancer"],
    setting: "Hormone receptor-positive, HER2-negative advanced breast cancer in Chinese women after at least one prior endocrine therapy: entinostat plus exemestane versus placebo plus exemestane",
    tldr: "A Chinese double-blind phase 3 trial showing that adding entinostat to exemestane improved progression-free survival in hormone receptor-positive, HER2-negative advanced breast cancer.",
    summary: "NCT03538171 randomised 354 Chinese women (2:1) with hormone receptor-positive, HER2-negative advanced breast cancer after at least one endocrine therapy to exemestane plus entinostat or placebo. The primary endpoint was independent-review progression-free survival.",
    result: "Median independent-review progression-free survival was 6.32 versus 3.72 months (multivariate hazard ratio 0.76, 95% CI 0.58 to 0.98; P = 0.046); overall survival was immature and grade 3 or higher adverse events occurred in 65.5% versus 19.3%.",
  },
  {
    ...trial("trial-walc", "NCT02107066", "PMC10417064", "paper-cartmel-walc-exercise-biomarkers-os-ovarian-2023"),
    keyPapers: ["paper-cartmel-walc-exercise-biomarkers-os-ovarian-2023", "paper-walc-exercise-neuropathy"],
    links: [registry("NCT02107066"), article("PMC10417064"), { label: "PubMed Central (neuropathy report)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10394582/" }],
    name: "WALC", status: "completed", yearReported: 2023,
    sponsor: "Yale University", enrolled: 144,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov NCT02107066 and the 2023 Cancer Medicine secondary report both record 144 randomised women (74 exercise, 70 attention-control), with 104 in the in-person biomarker subset.",
    drugs: [], cancers: ["ovarian"],
    setting: "Women with stage I to IV ovarian cancer after initial diagnosis: six-month home-based aerobic exercise intervention versus attention-control",
    tldr: "A randomised phase 3 lifestyle trial testing six months of aerobic exercise versus attention-control in 144 women with ovarian cancer.",
    summary: "The Women's Activity and Lifestyle Study in Connecticut (WALC) randomised 144 women with stage I to IV ovarian cancer to a six-month home-based aerobic exercise programme or weekly attention-control phone calls. OnCo links the 2023 secondary biomarker and exploratory survival report.",
    result: "Six-month exercise lowered serum insulin-like growth factor 1 (-14.2 ng/mL, P = 0.02) and leptin (-8.9 ng/mL, P = 0.02) in the 104-woman biomarker subset, with no difference in exploratory overall survival across all 144 women (24 of 74 versus 26 of 70 deaths; log-rank P = 0.99).",
  },
];
