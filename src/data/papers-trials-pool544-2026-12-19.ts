import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";

const ctLink = (nct: string, label?: string) => ({
  label: label ?? `ClinicalTrials.gov ${nct}`,
  url: `https://clinicaltrials.gov/study/${nct}`,
});
const isrctnLink = (id: string) => ({
  label: `ISRCTN ${id}`,
  url: `https://www.isrctn.com/${id}`,
});
const pmLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});
const pmcUrl = (pmcid: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  nct: string,
  extraLinks: Array<{ label: string; url: string }> = [],
): Pick<PaperInput, "kind" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"> {
  const url = pmcUrl(pmcid);
  return {
    kind: "paper",
    year: 2024,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      pmLink(pmid),
      { label: "Full text (PMC)", url },
      ctLink(nct),
      ...extraLinks,
    ],
  };
}

export const trialsPool544: TrialInput[] = [
  {
    kind: "trial",
    id: "crtcoesc",
    name: "CRTCOESC",
    nct: "NCT02025036",
    asOf,
    phase: "3",
    status: "negative",
    yearReported: 2024,
    enrolled: 246,
    enrolledBasis: "randomised",
    enrolledNote: "246 patients were randomly assigned among 297 screened; ClinicalTrials.gov lists 249 enrolled.",
    sponsor: "The First Affiliated Hospital of Henan University of Science and Technology",
    allocation: {
      method: "randomized",
      ratio: "1:1:1",
      masking: "open-label",
    },
    setting: "Adults aged 18 to 75 years with inoperable locally advanced oesophageal squamous cell carcinoma (cT1bN1 to 2M0 or T2 to T4aN0 to 2M0, ECOG performance status 0 to 2) receiving definitive concurrent intensity-modulated radiotherapy (50 Gy in 25 fractions)",
    tldr: "In a multicentre Chinese phase 3 trial in inoperable locally advanced oesophageal squamous cell carcinoma, definitive chemoradiotherapy with capecitabine or XELOX did not improve 2-year overall survival over fluorouracil plus cisplatin, though capecitabine caused fewer grade 3 or higher adverse events.",
    summary: "CRTCOESC randomly assigned 246 patients with inoperable locally advanced oesophageal squamous cell carcinoma 1:1:1 to definitive intensity-modulated radiotherapy (50 Gy in 25 fractions) with two cycles of capecitabine (n = 80), capecitabine plus oxaliplatin (XELOX, n = 85), or fluorouracil plus cisplatin (PF, n = 81). Patients in each arm underwent a second 1:1 randomisation to two cycles of consolidation chemotherapy using the same regimen (n = 121) or no consolidation chemotherapy (n = 125). Neither capecitabine nor XELOX improved 2-year overall survival compared with PF, while capecitabine had a lower incidence of grade 3 or higher adverse events during total therapy.",
    result: "At median follow-up of 33.6 months, 2-year overall survival was 75% with capecitabine (HR vs PF 0.91, 95% CI 0.61 to 1.35; nominal P = 0.637), 66.7% with XELOX (HR vs PF 0.86, 95% CI 0.58 to 1.27; P = 0.444), and 70.9% with PF; grade 3 or higher adverse events during total therapy occurred in 28.8%, 36.5%, and 45.7% (capecitabine vs PF nominal P = 0.034).",
    arms: [
      { name: "Capecitabine plus definitive intensity-modulated radiotherapy (50 Gy/25 fractions)", role: "experimental", n: 80 },
      { name: "XELOX (capecitabine plus oxaliplatin) plus definitive intensity-modulated radiotherapy (50 Gy/25 fractions)", role: "experimental", n: 85 },
      { name: "PF (fluorouracil plus cisplatin) plus definitive intensity-modulated radiotherapy (50 Gy/25 fractions)", role: "active-comparator", n: 81 },
    ],
    cancers: ["esophageal"],
    drugs: ["capecitabine", "oxaliplatin", "fluorouracil", "cisplatin"],
    keyPapers: ["paper-jia-crtcoesc-jco-2024"],
    links: [ctLink("NCT02025036"), pmLink("38710003")],
  },
];

export const papersPool544: PaperInput[] = [
  {
    ...article(
      "38763153",
      "PMC7616389",
      "10.1016/S0140-6736(24)00549-X",
      "The Lancet",
      "NCT00541047",
      [isrctnLink("ISRCTN40814031")],
    ),
    id: "paper-parker-radicals-hd-long-short-lancet-2024",
    name: "Duration of androgen deprivation therapy with postoperative radiotherapy for prostate cancer: a comparison of long-course versus short-course androgen deprivation therapy in the RADICALS-HD randomised trial",
    authors: "Parker CC, Kynaston H, Cook AD, Clarke NW, Catton CN, Cross WR, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 1523,
    trials: ["radicals-hd"],
    cancers: ["prostate"],
    drugs: ["bicalutamide", "degarelix", "leuprolide"],
    registrations: [
      { id: "ISRCTN40814031", relation: "primary-study", statedIn: "multiple" },
      { id: "NCT00541047", relation: "primary-study", statedIn: "multiple" },
    ],
    analysisTiming: {
      dataCutoff: "2021-12-31",
      medianFollowUpMonths: 106.8,
      population: "Intention-to-treat population (n = 1,523; median follow-up 8.9 years, IQR 7.0 to 10.0 years; database lock 27 May 2022)",
    },
    tldr: "In the RADICALS-HD short-versus-long comparison after radical prostatectomy, adding 24 months rather than 6 months of androgen deprivation therapy to postoperative radiotherapy improved 10-year metastasis-free survival from 71.9% to 78.1%, without an overall survival difference and with more grade 3 or higher toxicity.",
    summary: "Parker and colleagues randomly assigned 1,523 men scheduled for adjuvant (43%) or early salvage (57%) radiotherapy after radical prostatectomy across 138 centres in Canada, Denmark, Ireland, and the UK to 6 months (n = 761) or 24 months (n = 762) of androgen deprivation therapy (GnRH analogue, daily bicalutamide 150 mg, or monthly degarelix). At a median follow-up of 8.9 years (IQR 7.0 to 10.0) and 313 metastasis-free survival events, 24 months of androgen deprivation therapy improved metastasis-free survival, freedom from distant metastasis, clinical progression-free survival, and time to non-protocol hormone therapy, with no overall survival difference and higher RTOG grade 3 or higher toxicity.",
    findings: [
      "Primary endpoint metastasis-free survival favoured 24 months over 6 months of androgen deprivation therapy: 139 versus 174 events, stratified HR 0.773 (95% CI 0.612 to 0.975; log-rank P = 0.029; proportional hazards P = 0.078), with 10-year metastasis-free survival 78.1% (95% CI 74.2 to 81.5) versus 71.9% (95% CI 67.6 to 75.7) and 10-year RMST 9.12 versus 8.87 years.",
      "Overall survival did not differ significantly: 100 versus 111 deaths, stratified HR 0.880 (95% CI 0.663 to 1.169; P = 0.38), with 10-year overall survival 84.6% (95% CI 81.0 to 87.5) versus 82.0% (95% CI 78.3 to 85.2).",
      "Freedom from distant metastasis favoured long-course therapy (76 vs 117 events; HR 0.634, 95% CI 0.471 to 0.853; P = 0.0024; competing-risks sub-HR 0.623, 95% CI 0.467 to 0.831; P = 0.0013; 10-year rate 87.6% vs 80.8%), as did clinical progression-free survival (10-year RMST 8.73 vs 8.12 years; HR 0.728, non-proportional hazards P < 0.0001) and time to non-protocol ADT (10-year RMST 8.83 vs 8.32 years; HR 0.733, non-proportional hazards P = 0.0001).",
      "RTOG grade 3 or higher toxicity occurred in 142 of 757 (19%) participants on long-course therapy versus 105 of 753 (14%) on short-course therapy (P = 0.025; Table 3 chi-square trend P = 0.035), with 49 versus 24 serious adverse events (13 vs 5 definitely or probably treatment-related) and no treatment-related deaths.",
    ],
    whatItMeans: "Extending androgen deprivation therapy from 6 to 24 months alongside postoperative radiotherapy reduces distant metastases and improves 10-year metastasis-free survival by about 6 percentage points, at the cost of prolonged hormone suppression and higher clinician-reported toxicity.",
    caveats: [
      "Some people in the 6-month group were randomised three ways and also count in the separate comparison of 6 months with none, so the two reports are not independent.",
      "The trial was open-label, imaging was performed and read locally without central review during the conventional-imaging era (pre-PSMA PET), and race and ethnicity were not collected.",
      "The primary outcome was amended from disease-specific survival to metastasis-free survival in 2019 without reference to comparative trial data; overall survival had too few prostate cancer deaths (28 vs 39) to test an overall survival effect reliably.",
      "Table 2 prints a column heading typo of 'Long-course ADT (n=743)' instead of the true intention-to-treat arm size of n = 762 reported in the Abstract, Results, Table 1, Table 3, and Supplementary Table 1; Table 1 also prints '35 (95%)' for Denmark short-course participants (35 of 761 is 4.6%).",
      "Pre-specified subgroup forest plots by pre-radiotherapy PSA and Charlson Comorbidity Index appear only in Figure 3 (image-only); only their interaction P values (0.99 and 0.67) and the exploratory stratification-factor subgroups in Supplementary Table 1 are text-verifiable.",
    ],
  },
  {
    ...article(
      "38763154",
      "PMC7616360",
      "10.1016/S0140-6736(24)00548-8",
      "The Lancet",
      "NCT00541047",
      [isrctnLink("ISRCTN40814031")],
    ),
    id: "paper-parker-radicals-hd-short-none-lancet-2024",
    name: "Adding 6 months of androgen deprivation therapy to postoperative radiotherapy for prostate cancer: a comparison of short-course versus no androgen deprivation therapy in the RADICALS-HD randomised controlled trial",
    authors: "Parker CC, Clarke NW, Cook AD, Kynaston H, Catton CN, Cross WR, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 1480,
    trials: ["radicals-hd"],
    cancers: ["prostate"],
    drugs: ["bicalutamide", "degarelix", "leuprolide"],
    registrations: [
      { id: "ISRCTN40814031", relation: "primary-study", statedIn: "multiple" },
      { id: "NCT00541047", relation: "primary-study", statedIn: "multiple" },
    ],
    analysisTiming: {
      dataCutoff: "2021-12-31",
      medianFollowUpMonths: 108.0,
      population: "Intention-to-treat population (n = 1,480; median follow-up 9.0 years, IQR 7.1 to 10.1 years; database lock 27 May 2022)",
    },
    tldr: "In the RADICALS-HD none-versus-short comparison after radical prostatectomy, adding 6 months of androgen deprivation therapy to postoperative radiotherapy did not improve 10-year metastasis-free survival (80.4% vs 79.2%) or overall survival, though it delayed clinical progression and initiation of salvage hormone therapy.",
    summary: "Parker and colleagues randomly assigned 1,480 men due for adjuvant (29%) or early salvage (71%) radiotherapy after radical prostatectomy across 121 centres in Canada, Denmark, Ireland, and the UK to postoperative radiotherapy alone (n = 737) or radiotherapy with 6 months of androgen deprivation therapy (n = 743). At a median follow-up of 9.0 years (IQR 7.1 to 10.1) and 268 metastasis-free survival events, short-course androgen deprivation therapy did not improve metastasis-free survival, freedom from distant metastasis, or overall survival, but improved clinical progression-free survival and delayed non-protocol salvage hormone therapy without increasing grade 3 or higher RTOG toxicity.",
    findings: [
      "Primary endpoint metastasis-free survival did not differ significantly between 6 months of androgen deprivation therapy and no androgen deprivation therapy: 126 versus 142 events, stratified HR 0.886 (95% CI 0.688 to 1.140; log-rank P = 0.35; proportional hazards P = 0.71), with 10-year metastasis-free survival 80.4% (95% CI 76.6 to 83.6) versus 79.2% (95% CI 75.4 to 82.5).",
      "Overall survival (92 vs 98 deaths; HR 0.882, 95% CI 0.651 to 1.194; P = 0.42; 10-year OS 85.3% vs 85.6%) and freedom from distant metastasis (65 vs 79 events; HR 0.816, 95% CI 0.579 to 1.150; P = 0.24; competing-risks sub-HR 0.814, 95% CI 0.586 to 1.130; P = 0.22; 10-year rate 89.9% vs 88.1%) showed no significant difference.",
      "Short-course androgen deprivation therapy improved clinical progression-free survival (131 vs 210 events; HR 0.544, 95% CI 0.433 to 0.684; P < 0.0001; 10-year rate 79.4% vs 68.3%) and time to non-protocol salvage ADT (109 vs 176 events; HR 0.543, 95% CI 0.422 to 0.699; P < 0.0001; proportional hazards P = 0.0041; 10-year RMST 9.17 vs 8.45 years; 10-year freedom 82.3% vs 73.3%).",
      "RTOG grade 3 or higher toxicity was reported in 100 of 743 (14%) participants in the short-course ADT group versus 121 of 737 (17%) in the no ADT group (P = 0.15; Table 3 footnote notes missing toxicity data for 9 and 6 participants respectively), with 27 versus 33 serious adverse events and no treatment-related deaths.",
    ],
    whatItMeans: "In lower-risk postoperative radiotherapy patients eligible to omit hormone therapy, adding 6 months of androgen deprivation delays clinical progression and later salvage hormone therapy, but does not meaningfully improve 10-year metastasis-free or overall survival.",
    caveats: [
      "Some people in the 6-month group were randomised three ways and also count in the separate comparison of 6 with 24 months, so the two reports are not independent.",
      "The trial was open-label, imaging was conventional (pre-PSMA PET) without central review, 94% received prostate-bed-only radiotherapy without pelvic nodal irradiation, and race and ethnicity were not collected.",
      "This population had lower baseline risk than the short-versus-long comparison (11% Gleason >7 vs 29%, 16% stage T3b or higher vs 30%, 33% high CAPRA-S vs 52%) because clinicians and patients could choose a two-way comparison rather than three-way randomisation.",
      "Results prose and Abstract report grade 3 or higher toxicity using full randomised denominators (121 [17%] of 737 vs 100 [14%] of 743), whereas Table 3 footnote states toxicity data were missing for 6 no-ADT and 9 short-course participants (making 121/731 = 16.6% and 100/734 = 13.6%).",
      "Pre-specified subgroup forest plots by pre-radiotherapy PSA and Charlson Comorbidity Index appear only in Figure 3 (image-only); only their interaction P values (0.68 and 0.29) and the exploratory stratification-factor subgroups in Supplementary Table 1 are text-verifiable.",
    ],
  },
  {
    ...article(
      "38710003",
      "PMC11227300",
      "10.1200/JCO.23.02009",
      "Journal of Clinical Oncology",
      "NCT02025036",
    ),
    id: "paper-jia-crtcoesc-jco-2024",
    name: "Capecitabine or Capecitabine Plus Oxaliplatin Versus Fluorouracil Plus Cisplatin in Definitive Concurrent Chemoradiotherapy for Locally Advanced Esophageal Squamous Cell Carcinoma (CRTCOESC): A Multicenter, Randomized, Open-Label, Phase 3 Trial",
    authors: "Jia R, Shan T, Zheng A, Zhang Y, Lu P, Zhang G, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 246,
    trials: ["crtcoesc"],
    cancers: ["esophageal"],
    drugs: ["capecitabine", "oxaliplatin", "fluorouracil", "cisplatin"],
    registrations: [
      {
        id: "NCT02025036",
        relation: "primary-study",
        note: "Registered on ClinicalTrials.gov as NCT02025036; the registry identifier is not printed in the PMC full-text body.",
      },
    ],
    analysisTiming: {
      dataCutoff: "2023-06-27",
      medianFollowUpMonths: 33.6,
      population: "Intention-to-treat population (n = 246; median follow-up 33.6 months, IQR 18 to 46.8 months)",
      arms: [
        { name: "Capecitabine", medianFollowUpMonths: 35.3, spread: { type: "iqr", lower: 21.8, upper: 47.1 } },
        { name: "XELOX", medianFollowUpMonths: 34.5, spread: { type: "iqr", lower: 18.6, upper: 52.1 } },
        { name: "PF", medianFollowUpMonths: 31.1, spread: { type: "iqr", lower: 16.1, upper: 42.2 } },
      ],
    },
    tldr: "In the phase 3 CRTCOESC trial of definitive chemoradiotherapy for inoperable locally advanced oesophageal squamous cell carcinoma, neither capecitabine nor XELOX improved 2-year overall survival over fluorouracil plus cisplatin, while capecitabine had fewer grade 3 or higher adverse events.",
    summary: "Jia and colleagues randomly assigned 246 adults with inoperable locally advanced oesophageal squamous cell carcinoma 1:1:1 to definitive intensity-modulated radiotherapy (50 Gy in 25 fractions) combined with two cycles of capecitabine (n = 80), XELOX (n = 85), or fluorouracil plus cisplatin (PF, n = 81), followed by a second 1:1 randomisation to two cycles of consolidation chemotherapy (n = 121) or no consolidation chemotherapy (n = 125). At median follow-up of 33.6 months, 2-year overall survival did not differ significantly between regimens, capecitabine caused fewer grade 3 or higher adverse events than PF, and exploratory consolidation chemotherapy showed longer overall survival.",
    findings: [
      "Primary endpoint 2-year overall survival was 75% (95% CI 64 to 83.1) with capecitabine, 66.7% (95% CI 55.6 to 75.7) with XELOX, and 70.9% (95% CI 59.5 to 79.6) with PF, with median overall survival 40.9, 41.9, and 35.4 months (capecitabine vs PF HR 0.91, 95% CI 0.61 to 1.35, nominal P = 0.637; XELOX vs PF HR 0.86, 95% CI 0.58 to 1.27, P = 0.444).",
      "Co-primary endpoint grade 3 or higher adverse events during total therapy occurred in 23 of 80 (28.8%) patients on capecitabine, 31 of 85 (36.5%) on XELOX, and 37 of 81 (45.7%) on PF (capecitabine vs PF nominal P = 0.034; capecitabine vs XELOX nominal P = 0.332; XELOX vs PF nominal P = 0.270), with no adverse-event deaths.",
      "Secondary progression-free survival did not differ between arms (median 26.1 vs 30.2 vs 28.2 months; capecitabine vs PF HR 1.15, 95% CI 0.79 to 1.68, nominal P = 0.450; XELOX vs PF HR 0.91, 95% CI 0.62 to 1.33, nominal P = 0.615), and week-16 clinical complete response rates were 28 of 80 (35%), 32 of 85 (37.6%), and 27 of 81 (33.3%).",
      "In the exploratory second randomisation, consolidation chemotherapy (n = 121) versus no consolidation chemotherapy (n = 125) showed median overall survival 41.9 versus 36.9 months (HR 0.71, 95% CI 0.52 to 0.99; nominal P = 0.0403; 2-year OS 75.6% vs 66.3%) and median PFS 30.7 versus 24.9 months (HR 0.857, 95% CI 0.631 to 1.164; nominal P = 0.322), with similar grade 3 or higher adverse events (35.6% vs 38.3%; nominal P = 0.693).",
    ],
    whatItMeans: "CRTCOESC did not demonstrate superiority of capecitabine or XELOX over fluorouracil plus cisplatin for 2-year overall survival in inoperable locally advanced oesophageal squamous cell carcinoma, and the trial was powered for superiority rather than non-inferiority, though oral capecitabine was better tolerated than PF.",
    caveats: [
      "The trial was open-label, powered only to detect a large 20 percentage-point superiority gain in 2-year overall survival (HR 0.57) assuming 36% control 2-year OS, whereas observed PF 2-year OS was 70.9%; it was not designed or powered to establish non-inferiority.",
      "Type I error was controlled hierarchically only for XELOX versus PF followed by capecitabine versus PF for 2-year overall survival; because XELOX versus PF was not significant, all other P values (including capecitabine vs PF toxicity and exploratory consolidation comparisons) are nominal.",
      "The online Data Supplement (Tables S1 to S8 and Figs S1 to S2) is not archived in PubMed Central, so subgroup HRs (Fig S1) and phase-specific adverse event counts (Tables S2 to S8) could not be extracted beyond numbers printed in the main text.",
      "Table 3 lists 'Pneumonitis' under both Radiation induced (grade >=3: 7.5%, 3.5%, 6.2%) and Constitutional symptoms (grade >=3: 15%, 12.9%, 14.8%); Table 2 prints P = .45 for capecitabine versus PF PFS while Results prose prints P = .450.",
    ],
  },
  {
    ...article(
      "38748596",
      "PMC11379636",
      "10.1093/oncolo/oyae088",
      "The Oncologist",
      "NCT03901339",
    ),
    id: "paper-rugo-tropics-02-hrqol-oncologist-2024",
    name: "Health-related quality of life with sacituzumab govitecan in HR+/HER2- metastatic breast cancer in the phase III TROPiCS-02 trial",
    authors: "Rugo HS, Schmid P, Tolaney SM, Dalenc F, Marmé F, Shi L, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 543,
    trials: ["tropics-02"],
    cancers: ["breast-hr-positive"],
    drugs: ["sacituzumab-govitecan", "eribulin", "capecitabine", "gemcitabine", "vinorelbine"],
    registrations: [
      { id: "NCT03901339", relation: "primary-study", statedIn: "abstract" },
    ],
    analysisTiming: {
      dataCutoff: "2022-07-01",
    },
    tldr: "In exploratory patient-reported outcome analyses from the phase 3 TROPiCS-02 trial in heavily pretreated HR-positive, HER2-negative metastatic breast cancer, time to meaningful worsening or death in global quality of life, physical functioning and fatigue favoured sacituzumab govitecan over physician's choice chemotherapy, while diarrhoea was worse. These results were not formally tested.",
    summary: "Rugo and colleagues report exploratory health-related quality of life and symptomatic toxicity analyses from the open-label phase 3 TROPiCS-02 trial (second interim analysis cutoff 1 July 2022) comparing sacituzumab govitecan (n = 272 ITT; n = 236 EORTC QLQ-C30 evaluable) with treatment of physician's choice chemotherapy (n = 271 ITT; n = 210 EORTC QLQ-C30 evaluable). Across EORTC QLQ-C30 and EQ-5D-5L domains, time to first clinically meaningful worsening or death favoured sacituzumab govitecan for global health status/QoL, physical functioning, fatigue, emotional functioning, dyspnoea, insomnia, financial difficulties, and EQ-VAS. Overall LS mean changes in physical functioning and dyspnoea also favoured it, while diarrhoea was worse on both measures.",
    findings: [
      "Time to first clinically meaningful worsening or death favoured sacituzumab govitecan over chemotherapy for primary EORTC QLQ-C30 domains GHS/QoL (median 4.3 vs 3.0 months; stratified HR 0.751, 95% CI 0.612 to 0.922; P = 0.006), physical functioning (5.1 vs 4.2 months; HR 0.786, 95% CI 0.640 to 0.966; P = 0.022), and fatigue (2.2 vs 1.4 months; HR 0.732, 95% CI 0.598 to 0.894; P = 0.002), while role functioning (HR 0.912) and pain (HR 0.918) did not differ significantly.",
      "Among secondary domains, time to first meaningful worsening or death favoured sacituzumab govitecan for emotional functioning (HR 0.671), dyspnoea (HR 0.742), insomnia (HR 0.795), financial difficulties (HR 0.765), and EQ-VAS (HR 0.794), but favoured chemotherapy for diarrhoea (median 2.3 vs 6.1 months; HR 1.409, 95% CI 1.148 to 1.731; P < 0.01).",
      "In overall MMRM least-squares mean change from baseline up to cycle 11, between-arm differences favoured sacituzumab govitecan for physical functioning (+3.86, 95% CI 0.87 to 6.86; P < 0.05, below the 5-point between-group CID) and dyspnoea (-4.25, 95% CI -8.45 to -0.06; P < 0.05, exceeding the 4-point CID), did not differ significantly for GHS/QoL (+2.42, 95% CI -0.66 to 5.49), role functioning (+3.11), fatigue (-3.32), or pain (-1.63), and meaningfully favoured chemotherapy for diarrhoea (+10.38, 95% CI 6.32 to 14.45; P < 0.01, exceeding the 3-point CID).",
      "In the death-censored sensitivity analysis (Supplementary Table S2), GHS/QoL (HR 0.698), physical functioning (HR 0.751), fatigue (HR 0.730), emotional functioning (HR 0.632), dyspnoea (HR 0.686), and EQ-VAS (HR 0.751) remained favourable, whereas insomnia (HR 0.756) and financial difficulties (HR 1.094) lost significance, and both nausea/vomiting (HR 1.334) and diarrhoea (HR 2.374) worsened sooner with sacituzumab govitecan.",
    ],
    whatItMeans: "Patient-reported quality of life, physical functioning, fatigue and dyspnoea tended to favour sacituzumab govitecan over single-agent chemotherapy, and diarrhoea was clearly worse. The analyses were exploratory and open label, and more people in the chemotherapy group had no usable questionnaires, so the size of any benefit is uncertain.",
    caveats: [
      "All analyses in this report are labelled exploratory with P values unadjusted for multiplicity, the trial was open-label, and follow-up duration is not printed in this PRO paper (second interim analysis cutoff 1 July 2022).",
      "Substantial differential exclusion from the EORTC QLQ-C30-evaluable set occurred (36 [13.2%] of 272 SG vs 61 [22.5%] of 271 TPC missing baseline or all post-baseline assessments), and PROs were not collected after treatment discontinuation; non-evaluable TPC patients had worse clinical outcomes (ORR 1.6% vs 11.4%).",
      "Main time-to-worsening analyses treated death as an event; censoring death changed significance for insomnia, financial difficulties, and nausea/vomiting (Supplementary Table S2).",
      "PRO-CTCAE level 3 or 4 worsening proportions appear only in Figure 3 (image-only) without numeric tables in the main text or DOCX supplement.",
    ],
  },
];
