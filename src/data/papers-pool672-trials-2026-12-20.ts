import type { PaperInput } from "@/lib/schema";

export const papersPool672: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-hoyer-rarp-ventilation-2021",
    asOf: "2026-12-20",
    name: "Hemodynamic, renal and hormonal effects of lung protective ventilation during robot-assisted radical prostatectomy, analysis of secondary outcomes from a randomized controlled trial",
    authors: "Høyer S, Mose FH, Ekeløf P, et al.",
    journal: "BMC Anesthesiology",
    year: 2021,
    pmid: "34348666",
    doi: "10.1186/s12871-021-01401-x",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 24,
    changedPractice: false,
    tldr: "In a 24-patient randomised trial during robot-assisted radical prostatectomy, lung-protective ventilation produced minor postoperative differences in plasma brain natriuretic peptide and urinary markers compared with higher tidal volume ventilation, while both groups experienced a marked but transient intraoperative drop in creatinine clearance.",
    summary: "This secondary analysis of a single-blind randomised trial in Denmark included 24 men undergoing robot-assisted radical prostatectomy assigned equally to lung-protective ventilation (tidal volume 6 mL/kg ideal body weight, positive end-expiratory pressure 10 cm H2O; 12 patients) or conventional ventilation (tidal volume 10 mL/kg, positive end-expiratory pressure 4 cm H2O; 12 patients). Across all 24 patients combined, median creatinine clearance fell from 112.0 mL/min at baseline to 45.1 mL/min during surgery in Trendelenburg position (P = 0.006) and returned to baseline by postoperative day 1, accompanied by transient increases in renin, angiotensin II, and aldosterone. Between-group comparisons showed higher postoperative day 2 creatinine-adjusted urine albumin (16.4 versus 10.7 mmol/mmol creatinine; P = 0.012), day 2 urinary epithelial sodium channel (130.5 versus 108.3 ng/mmol creatinine; P = 0.045), and day 7 plasma brain natriuretic peptide (7.2 versus 3.2 pmol/L; P = 0.033) with lung-protective ventilation, although generalized linear models across timepoints showed no significant between-group differences. Median blood loss was 110 mL with lung-protective ventilation versus 250 mL with conventional ventilation, and no patient required blood transfusion.",
    whatItMeans: "Pneumoperitoneum and steep Trendelenburg positioning during robot-assisted radical prostatectomy cause a substantial but temporary drop in kidney filtration regardless of ventilation settings, while lung-protective ventilation was associated with only small, transient biochemical differences.",
    caveats: [
      "This report covers secondary physiological outcomes from a 24-patient single-centre trial powered for postoperative oxygenation rather than renal or hemodynamic endpoints.",
      "The Results prose refers to day 7 urine albumin and epithelial sodium channel differences, whereas urine collection ended at day 2 and Tables 5 and 6 report those Mann-Whitney P values (0.012 and 0.045) at postoperative day 2; generalized linear models across timepoints were not significant.",
      "Day 7 hemodynamic measurements were excluded because roughly half of patients had missing data, and perioperative medication use such as renin-angiotensin system inhibitors was not recorded."
    ],
    cohorts: [
      { name: "Randomised RARP ventilation cohort", n: 24, role: "study-cohort" }
    ],
    cancers: ["prostate"],
    drugs: [],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8340542/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34348666/" },
      { label: "Journal article", url: "https://doi.org/10.1186/s12871-021-01401-x" },
      { label: "ClinicalTrials.gov (NCT02551341)", url: "https://clinicaltrials.gov/study/NCT02551341" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02551341", url: "https://clinicaltrials.gov/study/NCT02551341", relation: "primary-study" }
    ],
    sampleFlow: [
      { stage: "Randomised RARP ventilation cohort", n: 24 }
    ]
  },
  {
    kind: "paper",
    id: "paper-van-cutsem-keynote-061-hrqol-2021",
    asOf: "2026-12-20",
    name: "Health-related quality of life in advanced gastric/gastroesophageal junction cancer with second-line pembrolizumab in KEYNOTE-061",
    authors: "Van Cutsem E, Amonkar M, Fuchs CS, et al.",
    journal: "Gastric Cancer",
    year: 2021,
    pmid: "34363528",
    doi: "10.1007/s10120-021-01200-w",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 371,
    changedPractice: false,
    tldr: "In prespecified exploratory quality-of-life analyses from KEYNOTE-061, second-line pembrolizumab and paclitaxel showed broadly similar global health status changes at week 12 and similar time to deterioration in PD-L1-positive advanced gastric or gastro-oesophageal junction cancer.",
    summary: "Among 395 patients with PD-L1 combined positive score 1 or higher randomised in KEYNOTE-061, 371 (188 pembrolizumab, 183 paclitaxel) received at least one dose and completed at least one quality-of-life questionnaire. At week 12, EORTC QLQ-C30 completion was 97 of 188 (51.6%) with pembrolizumab and 101 of 183 (55.2%) with paclitaxel, while compliance among on-study patients was 86.6% and 82.1%. Least-squares mean change from baseline to week 12 in EORTC QLQ-C30 global health status/quality of life did not differ between pembrolizumab and paclitaxel (difference −3.54 points; 95% confidence interval −8.92 to 1.84; nominal P = 0.196). EQ-5D-3L utility score change at week 12 was −0.07 lower with pembrolizumab (95% confidence interval −0.13 to −0.01; nominal P = 0.029), whereas visual analog scale change did not differ (−2.37; 95% confidence interval −7.17 to 2.43; nominal P = 0.331). Time to deterioration was similar for global health status (median 10.1 versus 6.9 months; hazard ratio 1.06, 95% confidence interval 0.71 to 1.58), nausea/vomiting (hazard ratio 0.81), appetite loss (hazard ratio 1.22), and EORTC QLQ-STO22 pain (hazard ratio 1.09).",
    whatItMeans: "In second-line PD-L1-positive gastric or gastro-oesophageal junction cancer where KEYNOTE-061 missed its primary survival endpoints, overall quality of life at week 12 was broadly similar between pembrolizumab and paclitaxel, with both arms showing modest worsening early on.",
    caveats: [
      "KEYNOTE-061 missed its primary overall survival and progression-free survival endpoints, and all health-related quality-of-life analyses were exploratory with nominal P values and no formal hypothesis testing.",
      "The trial was open-label and questionnaire completion dropped to 51.6% with pembrolizumab and 55.2% with paclitaxel by week 12 largely because of disease progression.",
      "A published correction notice exists (PMID 34536168, doi:10.1007/s10120-021-01248-8), whose full text is not open access in PubMed Central and could not be read."
    ],
    cohorts: [
      { name: "KEYNOTE-061 PD-L1 CPS >= 1 HRQoL analysis population", n: 371, role: "study-cohort" }
    ],
    cancers: ["gastric"],
    drugs: ["pembrolizumab", "paclitaxel"],
    trials: ["keynote-061"],
    related: ["paper-keynote-061-shitara-2023"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8502140/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34363528/" },
      { label: "Journal article", url: "https://doi.org/10.1007/s10120-021-01200-w" },
      { label: "ClinicalTrials.gov (NCT02370498)", url: "https://clinicaltrials.gov/study/NCT02370498" },
      { label: "Published correction (PMID 34536168)", url: "https://pubmed.ncbi.nlm.nih.gov/34536168/" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02370498", url: "https://clinicaltrials.gov/study/NCT02370498", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "PD-L1 CPS >= 1 randomised population", n: 395 },
      { stage: "HRQoL analysis population", n: 371 }
    ]
  },
  {
    kind: "paper",
    id: "paper-powles-meteor-plasma-biomarkers-2021",
    asOf: "2026-12-20",
    name: "Outcomes based on plasma biomarkers in METEOR, a randomized phase 3 trial of cabozantinib vs everolimus in advanced renal cell carcinoma",
    authors: "Powles T, Choueiri TK, Motzer RJ, et al.",
    journal: "BMC Cancer",
    year: 2021,
    pmid: "34364385",
    doi: "10.1186/s12885-021-08630-w",
    paperType: "rct",
    studyRole: "biomarker-substudy",
    participants: 621,
    changedPractice: false,
    tldr: "In exploratory plasma biomarker analyses of 621 patients from the phase 3 METEOR trial in advanced renal cell carcinoma, cabozantinib was favoured over everolimus across both low and high baseline biomarker strata, while low baseline HGF was consistently prognostic for longer progression-free and overall survival.",
    summary: "Baseline plasma samples were analysed from 621 of 658 randomised METEOR patients (316 cabozantinib, 305 everolimus) and week 4 paired samples from 584 patients (304 cabozantinib, 280 everolimus) for eight proteins (CA9, HGF, MET, GAS6, AXL, VEGF, VEGFR2, and IL-8). Across both low and high baseline strata of all biomarkers, hazard ratios favoured cabozantinib over everolimus (all progression-free survival hazard ratios 0.65 or lower; all overall survival hazard ratios 0.78 or lower). Within treatment arms, high versus low baseline HGF was associated with shorter progression-free survival with cabozantinib (hazard ratio 1.77, 95% confidence interval 1.30 to 2.40) and everolimus (hazard ratio 1.48, 95% confidence interval 1.12 to 1.95), and shorter overall survival with cabozantinib (hazard ratio 2.79, 95% confidence interval 1.92 to 4.05) and everolimus (hazard ratio 1.78, 95% confidence interval 1.32 to 2.42). In multi-biomarker multivariable models, baseline HGF remained independently prognostic for progression-free survival in both arms (cabozantinib hazard ratio 1.46, P = 0.04; everolimus hazard ratio 1.37, P = 0.03) and for overall survival with cabozantinib (hazard ratio 2.17, P < 0.001), alongside GAS6 (hazard ratio 1.62, P = 0.02) and VEGF (hazard ratio 1.62, P = 0.03). Baseline AXL showed a nominal interaction with treatment for progression-free survival when dichotomized (P for interaction = 0.02; 0.013 adjusted for IMDC risk) but not when modelled continuously.",
    whatItMeans: "Baseline plasma HGF and related angiogenic or MET/AXL pathway ligands track prognosis in previously treated advanced clear-cell renal cell carcinoma, but none of the tested plasma biomarkers identified a subgroup that failed to benefit from cabozantinib over everolimus.",
    caveats: [
      "This was a retrospective exploratory biomarker analysis with no adjustment for multiple testing across eight biomarkers, two endpoints, and multiple models.",
      "The nominal treatment-by-AXL interaction for progression-free survival appeared only in dichotomized analyses and was not confirmed when baseline AXL was modelled as a continuous variable.",
      "A published correction (PMID 34525968, PMC8442414) replaced mistakenly published uncorrected page proofs, fixing author affiliation notes, Table 1 note wording, Figure 1 footnote, Table 6 punctuation, and the supplementary file."
    ],
    cohorts: [
      { name: "METEOR baseline plasma biomarker cohort", n: 621, role: "study-cohort" },
      { name: "METEOR week 4 paired plasma biomarker cohort", n: 584, role: "study-cohort" }
    ],
    cancers: ["rcc"],
    drugs: ["cabozantinib", "everolimus"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8349489/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34364385/" },
      { label: "Journal article", url: "https://doi.org/10.1186/s12885-021-08630-w" },
      { label: "ClinicalTrials.gov (NCT01865747)", url: "https://clinicaltrials.gov/study/NCT01865747" },
      { label: "Published correction (PMID 34525968)", url: "https://pubmed.ncbi.nlm.nih.gov/34525968/" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT01865747", url: "https://clinicaltrials.gov/study/NCT01865747", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "METEOR randomised population", n: 658 },
      { stage: "Baseline plasma biomarker cohort", n: 621 },
      { stage: "Week 4 paired plasma biomarker cohort", n: 584 }
    ]
  },
  {
    kind: "paper",
    id: "paper-fujiwara-paola-1-japan-2021",
    asOf: "2026-12-20",
    name: "Olaparib plus bevacizumab as maintenance therapy in patients with newly diagnosed, advanced ovarian cancer: Japan subset from the PAOLA-1/ENGOT-ov25 trial",
    authors: "Fujiwara K, Fujiwara H, Yoshida H, et al.",
    journal: "Journal of Gynecologic Oncology",
    year: 2021,
    pmid: "34378365",
    doi: "10.3802/jgo.2021.32.e82",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 24,
    changedPractice: false,
    tldr: "In the prespecified 24-patient Japan subset of PAOLA-1, maintenance olaparib plus bevacizumab had a median progression-free survival of 27.4 versus 19.4 months with placebo plus bevacizumab (hazard ratio 0.34, 95% confidence interval 0.11 to 1.00), with a safety profile broadly consistent with the global trial.",
    summary: "Of 806 patients randomised globally in PAOLA-1/ENGOT-ov25, 24 were enrolled across 7 centres in Japan (15 olaparib plus bevacizumab, 9 placebo plus bevacizumab), including 16 with homologous recombination deficiency-positive tumours. At the primary data cutoff (March 22, 2019; median follow-up 27.7 months with olaparib plus bevacizumab and 24.0 months with placebo plus bevacizumab), 16 progression-free survival events had occurred (8 in each arm). Investigator-assessed median progression-free survival was 27.4 versus 19.4 months (hazard ratio 0.34; 95% confidence interval 0.11 to 1.00), and blinded independent central review gave a median of 27.2 versus 18.3 months (hazard ratio 0.40; 95% confidence interval 0.13 to 1.23). In the 16-patient homologous recombination deficiency-positive subgroup, the hazard ratio was 0.57 (95% confidence interval 0.16 to 2.09), and median time to second progression (PFS2) was 28.7 versus 28.6 months (hazard ratio 0.88; 95% confidence interval 0.28 to 3.02). Serious adverse events occurred in 27% versus 22%, adverse-event discontinuations in 27% versus 11%, and dose reductions in 60% versus 0%, with no fatal adverse events and no cases of myelodysplastic syndrome or acute myeloid leukaemia.",
    whatItMeans: "Outcomes and side effects in Japanese patients enrolled in PAOLA-1 were directionally consistent with the global trial, though the 24-patient sample size leaves wide confidence intervals and prevents definitive subgroup conclusions on its own.",
    caveats: [
      "The Japan subset included only 24 patients (15 olaparib plus bevacizumab, 9 placebo plus bevacizumab) and was not powered to detect a statistically significant difference between arms.",
      "More patients in the olaparib plus bevacizumab arm had macroscopic residual disease after upfront surgery (8 of 8 upfront-surgery patients versus 3 of 5 in the placebo arm), and overall survival was not evaluable because of the small sample size.",
      "Although the text describes investigator-assessed progression-free survival as significantly longer, the 95% confidence interval upper bound reaches 1.00 (0.11 to 1.00) and the blinded central review and HRD-positive intervals cross 1.00."
    ],
    cohorts: [
      { name: "PAOLA-1 Japan subset ITT population", n: 24, role: "study-cohort" },
      { name: "PAOLA-1 Japan subset HRD-positive subgroup", n: 16, role: "study-cohort" }
    ],
    cancers: ["ovarian"],
    drugs: ["olaparib", "bevacizumab"],
    trials: ["paola-1"],
    related: ["paper-paola-1-nejm-2019"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8362816/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34378365/" },
      { label: "Journal article", url: "https://doi.org/10.3802/jgo.2021.32.e82" },
      { label: "ClinicalTrials.gov (NCT02477644)", url: "https://clinicaltrials.gov/study/NCT02477644" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02477644", url: "https://clinicaltrials.gov/study/NCT02477644", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "PAOLA-1 global randomised population", n: 806 },
      { stage: "PAOLA-1 Japan subset ITT population", n: 24 },
      { stage: "PAOLA-1 Japan subset HRD-positive subgroup", n: 16 }
    ]
  }
];
