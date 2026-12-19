import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const fullText = (id: string) => ({ label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

export const trialsPool542: TrialInput[] = [
  {
    kind: "trial",
    id: "nct03950154",
    name: "XELOX plus bevacizumab with or without PD1-T cells in metastatic colorectal cancer",
    nct: "NCT03950154",
    asOf,
    phase: "3",
    status: "positive",
    design: "superiority",
    sponsor: "Tianjin Medical University Cancer Institute and Hospital",
    yearReported: 2024,
    enrolled: 202,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists an estimated enrolment of 198; the published phase 3 report randomised 202 participants.",
    cancers: ["colorectal"],
    drugs: ["capecitabine", "oxaliplatin", "bevacizumab"],
    keyPapers: ["paper-pan-pd1t-xelox-bev-mcrc-2024"],
    setting: "Previously untreated unresectable metastatic colorectal cancer: first-line capecitabine, oxaliplatin and bevacizumab with or without autologous PD-1 blockade-activated DC-CIK cells (PD1-T cells)",
    tldr: "Adding autologous PD1-T cell infusions to first-line XELOX and bevacizumab lengthened progression-free and overall survival in a Chinese phase 3 trial.",
    summary: "Four centres in China randomly assigned 202 people with untreated unresectable metastatic colorectal cancer to first-line XELOX plus bevacizumab alone or with up to six cycles of autologous PD-1 blockade-activated DC-CIK (PD1-T) cells, followed by capecitabine and bevacizumab maintenance. The primary endpoint was progression-free survival.",
    result: "Median progression-free survival was 14.8 versus 9.9 months (hazard ratio 0.60, 95% confidence interval 0.40 to 0.88; p = 0.009) and median overall survival was not reached versus 25.6 months (hazard ratio 0.57, 95% confidence interval 0.33 to 0.98; p = 0.043) at 19.5 months median follow-up.",
    links: [registry("NCT03950154"), fullText("PMC10987514")],
  },
];

function publication(
  pmid: string,
  pmcid: string,
  doi: string,
  trial: string,
  nct: string,
  year: number,
  studyRole: NonNullable<PaperInput["studyRole"]>,
) {
  return {
    kind: "paper",
    paperType: "rct",
    asOf,
    year,
    pmid,
    doi,
    trials: [trial],
    studyRole,
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry(nct).url, relation: "parent-trial" }],
    reading: { source: "PubMed Central", version: "published", pmcid, url: fullText(pmcid).url, accessed: asOf },
    links: [
      fullText(pmcid),
      { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      registry(nct),
    ],
  } satisfies Partial<PaperInput>;
}

export const papersPool542: PaperInput[] = [
  {
    ...publication("38565886", "PMC10987514", "10.1038/s41392-024-01788-2", "nct03950154", "NCT03950154", 2024, "primary-report"),
    id: "paper-pan-pd1t-xelox-bev-mcrc-2024",
    name: "XELOX plus bevacizumab with or without autologous PD1-T cell immunotherapy in untreated metastatic colorectal cancer",
    authors: "Pan QZ, Zhao JJ, Liu L, et al.",
    journal: "Signal Transduction and Targeted Therapy",
    cancers: ["colorectal"],
    drugs: ["capecitabine", "oxaliplatin", "bevacizumab"],
    participants: 202,
    analysisTiming: { dataCutoff: "2022-09-09" },
    tldr: "Adding autologous PD1-T cell infusions to first-line XELOX plus bevacizumab lengthened progression-free and overall survival, with similar rates of severe treatment-related side effects.",
    summary: "This open-label phase 3 trial at four Chinese centres randomly assigned 100 people to XELOX plus bevacizumab with autologous PD-1 blockade-activated DC-CIK (PD1-T) cells and 102 to XELOX plus bevacizumab alone. Tumour response was assessed by an independent masked radiologist at each site. Median follow-up was 19.5 months.",
    findings: [
      "Median progression-free survival was 14.8 months with PD1-T cells versus 9.9 months with standard treatment alone (stratified hazard ratio 0.60, 95% confidence interval 0.40 to 0.88; p = 0.009).",
      "Median overall survival was not reached with PD1-T cells versus 25.6 months in the control group (stratified hazard ratio 0.57, 95% confidence interval 0.33 to 0.98; p = 0.043), based on 56 deaths.",
      "Objective response rates did not differ clearly (54.0% versus 47.1%, p = 0.324), while median duration of response was 13.4 versus 7.0 months (p = 0.011).",
      "Grade 3 or higher treatment-related adverse events affected 20 of 100 people (20.0%) in the immunotherapy group and 24 of 102 (23.5%) in the control group, with no treatment-related deaths.",
    ],
    whatItMeans: "This single-country open-label trial suggests clinical benefit from adding autologous PD1-T cell infusions to first-line chemotherapy and bevacizumab, including in mismatch repair-proficient disease. Independent confirmation outside four Chinese centres has not yet been reported.",
    caveats: [
      "The authors note that progression, the primary endpoint, was not centrally reviewed and that random allocation was handled manually with envelopes, which is more prone to error than a central system.",
      "The trial was open label at four centres in China, and overall survival remained immature with 56 deaths across 202 participants.",
      "Mismatch repair, RAS and BRAF testing was missing in 11.9% to 15.3% of participants. Table 1 prints 76.3% for 88 of 102 proficient mismatch repair tumours in the control arm (88 of 102 is 86.3%).",
      "The Results text prints 4.0% for 4 of 102 control participants discontinuing for treatment-related adverse events, and Supplementary Table 2 prints 56.0% on two single-patient rows.",
    ],
  },
  {
    ...publication("38583574", "PMC7617161", "10.1016/j.annonc.2024.03.010", "radicals-rt", "NCT00541047", 2024, "updated-analysis"),
    id: "paper-radicals-rt-long-term-2024",
    name: "Long-term outcomes of adjuvant versus salvage radiotherapy after radical prostatectomy in RADICALS-RT",
    authors: "Parker CC, Petersen PM, Cook AD, et al.",
    journal: "Annals of Oncology",
    cancers: ["prostate"],
    participants: 1396,
    analysisTiming: { dataCutoff: "2021-12-31" },
    tldr: "At a median 7.8 years of follow-up, routine adjuvant radiotherapy after prostatectomy did not significantly improve freedom from distant metastases or overall survival over early salvage radiotherapy and increased urinary and bowel harm.",
    summary: "RADICALS-RT randomly assigned 1,396 men after radical prostatectomy with at least one recurrence risk factor to adjuvant radiotherapy (697 men) or an observation policy with early salvage radiotherapy upon PSA failure (699 men). This final report presents the primary outcome of freedom from distant metastases alongside long-term survival, biochemical control and toxicity.",
    findings: [
      "With 80 distant metastasis or prostate cancer death events (32 adjuvant versus 48 salvage policy), 10-year freedom from distant metastases was 92.7% versus 89.6% (hazard ratio 0.681, 95% confidence interval 0.432 to 1.072; p = 0.095).",
      "Overall survival showed no clear difference with 109 deaths (52 versus 57; hazard ratio 0.980, 95% confidence interval 0.667 to 1.440; p = 0.917; 10-year survival 87.6% versus 87.4%).",
      "Biochemical progression-free survival (hazard ratio 0.972, p = 0.822) and initiation of non-protocol hormone therapy (hazard ratio 0.832, p = 0.297) did not differ significantly, while 39% (270 of 699) of the salvage-policy group had started radiotherapy.",
      "Late radiation toxicity remained more frequent with adjuvant radiotherapy, and patient-reported faecal incontinence remained significantly worse at 10 years (p = 0.017).",
    ],
    whatItMeans: "With observation and early salvage radiotherapy for PSA failure, most men had not needed radiotherapy at this follow-up. No clear difference in distant metastases or overall survival was found, though the interval for metastases allows a modest benefit from adjuvant radiotherapy.",
    caveats: [
      "Prostate cancer-specific mortality had only 17 events (4 versus 13; hazard ratio 0.330, 95% confidence interval 0.107 to 1.023, log-rank p = 0.044); the authors caution against over-interpreting this small event count.",
      "The abstract prints 649 of 697 starting adjuvant radiotherapy within 6 months while the Results text prints 648 of 697. The Results text also reverses the group names on the pelvic nodal radiotherapy sentence (21 of 650 and 17 of 270), and Table 2 mislabels the 10-year non-protocol hormone therapy row as FFDM.",
    ],
  },
  {
    ...publication("38607410", "PMC11225676", "10.1182/bloodadvances.2023012430", "ino-vate", "NCT01564784", 2024, "biomarker-substudy"),
    id: "paper-ino-vate-molecular-profile-2024",
    name: "Leukemic molecular profile and efficacy of inotuzumab ozogamicin in relapsed or refractory ALL in INO-VATE",
    authors: "Zhao Y, Laird AD, Roberts KG, et al.",
    journal: "Blood Advances",
    cancers: ["all-leukemia"],
    drugs: ["inotuzumab-ozogamicin"],
    participants: 91,
    analysisTiming: { dataCutoff: "2017-01-04" },
    tldr: "In a small retrospective subgroup of INO-VATE with RNA sequencing, remission rates were higher with inotuzumab ozogamicin than with standard chemotherapy across leukaemic subtypes, including BCR::ABL1-like and TP53-altered disease.",
    summary: "This post hoc biomarker study analysed pretreatment bone marrow RNA sequencing from 91 of 326 randomised adults in the phase 3 INO-VATE trial (43 assigned inotuzumab ozogamicin and 48 standard chemotherapy) using the January 2017 final dataset.",
    findings: [
      "Across the 91 profiled participants, complete remission or remission with incomplete count recovery occurred in 74.4% with inotuzumab ozogamicin versus 33.3% with standard chemotherapy (p < 0.0001).",
      "Remission rates were higher with inotuzumab ozogamicin in BCR::ABL1-like ALL (6 of 7 versus 0 of 5; reported p = 0.0076), in TP53-altered ALL (5 of 5 versus 1 of 8; p = 0.0047), and in high-risk BCR::ABL1-negative subtypes (10 of 12 versus 2 of 19; p < 0.0001).",
      "Progression-free survival favoured inotuzumab ozogamicin in the high-risk BCR::ABL1-negative group (hazard ratio 0.236, 97.5% confidence interval 0.081 to 0.686) and the low-blast group (hazard ratio 0.276, 97.5% confidence interval 0.086 to 0.884).",
    ],
    whatItMeans: "These exploratory findings suggest inotuzumab ozogamicin can induce remissions even in genetically high-risk relapsed or refractory B-cell acute lymphoblastic leukaemia, though numbers per genetic subtype are very small.",
    caveats: [
      "Only 91 of 326 randomised participants had evaluable bone marrow samples collected after protocol amendment 2, and 25 of 91 could not be subtyped because blast content was below 30%. P values were not adjusted for multiple testing.",
      "The reported p = 0.0076 for BCR::ABL1-like remission (6 of 7 versus 0 of 5) matches a one-sided Fisher exact test, whereas a two-sided Fisher exact test gives 0.0152. Detailed estimates for other subtypes and mutations appear only in Figures 3 to 5.",
    ],
  },
  {
    ...publication("38607538", "PMC11199245", "10.1007/s10388-024-01053-z", "keynote-590", "NCT03189719", 2024, "secondary-analysis"),
    id: "paper-keynote-590-japan-extended-2024",
    name: "One-year extended follow-up and tumour shrinkage analyses in the Japanese subgroup of KEYNOTE-590",
    authors: "Kato K, Kojima T, Hara H, et al.",
    journal: "Esophagus",
    cancers: ["esophageal"],
    drugs: ["pembrolizumab", "cisplatin", "fluorouracil"],
    participants: 141,
    analysisTiming: { dataCutoff: "2021-07-09" },
    tldr: "At 36.6 months median follow-up in the Japanese subgroup of KEYNOTE-590, progression-free survival favoured pembrolizumab plus chemotherapy, while the overall survival interval crossed no effect. Deeper or earlier tumour shrinkage on pembrolizumab was associated with longer survival.",
    summary: "This report updates the 141 participants enrolled in Japan in the phase 3 KEYNOTE-590 trial (74 pembrolizumab plus cisplatin and fluorouracil; 67 placebo plus chemotherapy) at the July 2021 data cutoff, and adds post hoc exploratory analyses of early tumour shrinkage at 9 weeks and depth of response within the pembrolizumab arm. A later five-year report (July 2023 cutoff) subsequently updated overall survival, progression-free survival, response and safety for this same Japanese subgroup.",
    findings: [
      "At 36.6 months median follow-up, 24-month overall survival was 41.9% versus 34.3% overall (hazard ratio 0.70, 95% confidence interval 0.47 to 1.03) and 24-month progression-free survival was 19.0% versus 2.3% (hazard ratio 0.57, 95% confidence interval 0.39 to 0.83).",
      "Within the pembrolizumab plus chemotherapy arm, early tumour shrinkage of at least 20% at 9 weeks (55 of 74 participants) was associated with longer median overall survival (28.4 versus 6.4 months; hazard ratio 0.23, 95% confidence interval 0.12 to 0.42) and progression-free survival (8.2 versus 3.9 months; hazard ratio 0.24, 95% confidence interval 0.13 to 0.43).",
      "Maximum tumour shrinkage of at least 60% (31 of 74 participants) was likewise associated with longer median overall survival (35.8 versus 13.9 months; hazard ratio 0.37, 95% confidence interval 0.20 to 0.68) and progression-free survival (12.2 versus 4.3 months; hazard ratio 0.24, 95% confidence interval 0.13 to 0.43).",
      "Grade 3 to 5 treatment-related adverse events affected 55 of 74 participants (74.3%) with pembrolizumab plus chemotherapy and 41 of 67 (61.2%) with placebo plus chemotherapy.",
    ],
    whatItMeans: "The 36.6-month Japanese subgroup efficacy and safety estimates have since been superseded by the five-year Japanese follow-up report. The post hoc tumour-shrinkage analyses show an on-treatment prognostic association within the pembrolizumab arm, not a randomised comparison.",
    caveats: [
      "The Japanese subgroup analysis had no alpha allocation or multiplicity adjustment. Early tumour shrinkage and depth of response thresholds (20% and 60%) were chosen post hoc because they minimised hazard ratios and were not evaluated in the placebo arm; conditioning on post-randomisation tumour response introduces guarantee-time bias.",
      "The safety text prints 7 of 67 patients (9.5%) discontinuing for immune-mediated adverse events in the pembrolizumab arm (7 of 74 is 9.5%). Supplementary Online Resources 1 to 8 are image-only pages in the PMC supplement PDF and could not be text-verified.",
    ],
  },
];
