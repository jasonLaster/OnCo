import type { PaperInput, TrialInput } from "@/lib/schema";

export const papersPool602: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-epic-palliative-upper-gi-2024",
    name: "Early palliative care and overall survival in patients with metastatic upper gastrointestinal cancers (EPIC): a multicentre, open-label, randomised controlled phase 3 trial.",
    pmid: "39526177",
    doi: "10.1016/j.eclinm.2024.102470",
    year: 2024,
    journal: "eClinicalMedicine",
    authors: "Adenis A, Da Silva A, Ben Abdelghani M, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    findings: [
      "In the EPIC randomised trial of 470 patients with metastatic upper gastrointestinal cancer, adding scheduled early palliative care visits to standard oncological care did not improve overall survival compared with standard oncological care alone (median 7.0 versus 8.6 months; stratified hazard ratio 1.04, 95% CI 0.86 to 1.26; P = 0.68).",
      "Time until definitive deterioration in quality of life, mood scores, chemotherapy in the last month of life, and completion of advanced directives did not differ significantly between arms."
    ],
    caveats: [
      "The trial was open-label and 31.8% of patients in the early palliative care arm did not complete all planned visits over their survival duration, while 22.7% of patients in the standard care arm received palliative care for worsening health.",
      "Baseline anxiety was more common in the early palliative care arm (56.8% versus 41.6% with doubtful or definite anxiety)."
    ],
    whatItMeans: "In metastatic upper gastrointestinal cancers, early scheduled palliative care visits did not extend survival or delay quality-of-life deterioration compared with standard oncology care with on-demand palliative referral.",
    cancers: ["pancreatic", "biliary-tract-cancer", "gastric", "esophageal"],
    trials: ["nct02853474"],
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT02853474",
        url: "https://clinicaltrials.gov/study/NCT02853474",
        relation: "primary-study"
      }
    ],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11544378/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT02853474" }
    ],
    asOf: "2026-12-20",
    tldr: "In EPIC, adding scheduled early palliative care visits to standard oncology care did not improve overall survival or quality of life in metastatic upper gastrointestinal cancer.",
    summary: "EPIC randomised 470 patients with metastatic pancreatic, biliary tract, gastric, or oesophageal cancer across 19 French centres to monthly early palliative care visits plus standard oncology care or standard care alone. After a median follow-up of 46 months and 435 deaths, overall survival, quality-of-life deterioration, and end-of-life care markers were similar between arms."
  },
  {
    kind: "paper",
    id: "paper-huppert-sequential-adcs-her2-low-2025",
    name: "Multicenter retrospective cohort study of the sequential use of the antibody-drug conjugates (ADCs) trastuzumab deruxtecan (T-DXd) and sacituzumab govitecan (SG) in patients with HER2-low metastatic breast cancer (MBC).",
    pmid: "40234477",
    doi: "10.1038/s41523-025-00748-5",
    year: 2025,
    journal: "npj Breast Cancer",
    authors: "Huppert LA, Mahtani R, Fisch S, et al.",
    paperType: "real-world",
    studyRole: "primary-report",
    findings: [
      "Across 84 patients with HER2-low metastatic breast cancer treated sequentially with trastuzumab deruxtecan and sacituzumab govitecan, response rates and time to treatment failure were consistently higher for the first antibody-drug conjugate than the second regardless of hormone receptor status or sequence order.",
      "Any-grade interstitial lung disease or pneumonitis occurred in 14 of 84 patients (16.7%) during trastuzumab deruxtecan, including 3 fatal grade 5 events (3.6%)."
    ],
    caveats: [
      "This was a retrospective chart review across five centres without randomisation, so treatment order reflects clinical selection and prior lines of therapy.",
      "Real-world responses were investigator-assessed without formal RECIST reads, and only three patients with hormone receptor-negative disease received trastuzumab deruxtecan before sacituzumab govitecan."
    ],
    whatItMeans: "Sequential use of two topoisomerase I inhibitor antibody-drug conjugates showed lower activity for the second agent, supporting prospective trials to define optimal sequencing.",
    cancers: ["breast-cancer", "tnbc"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12000457/" }
    ],
    asOf: "2026-12-20",
    tldr: "In a retrospective cohort of 84 patients with HER2-low metastatic breast cancer, the second sequential antibody-drug conjugate had lower response rates and shorter time to treatment failure than the first.",
    summary: "Huppert and colleagues reviewed records from 84 patients with HER2-low metastatic breast cancer who received both trastuzumab deruxtecan and sacituzumab govitecan sequentially at five institutions. Time to treatment failure and investigator-assessed responses were lower on the second agent in both hormone receptor-positive and hormone receptor-negative disease, and 16.7% developed interstitial lung disease on trastuzumab deruxtecan."
  },
  {
    kind: "paper",
    id: "paper-lazaratos-tdxd-mbc-2024",
    name: "The Real-World Clinical Outcomes of Heavily Pretreated HER2+ and HER2-Low Metastatic Breast Cancer Patients Treated with Trastuzumab Deruxtecan at a Single Centre.",
    pmid: "39851917",
    doi: "10.3390/curroncol32010001",
    year: 2024,
    journal: "Current Oncology",
    authors: "Lazaratos AM, Dankner M, Hamouda A, et al.",
    paperType: "real-world",
    studyRole: "primary-report",
    findings: [
      "Among 33 evaluable heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 21 (63.6%) had an objective response, including 3 complete responses (9.1%).",
      "No grade 4 or 5 toxicities were reported, while 4 of 38 patients (10.5%) developed pneumonitis and 3 of 38 (7.9%) discontinued treatment due to adverse events."
    ],
    caveats: [
      "This was a small, uncontrolled, single-centre retrospective case series of 38 patients with a median follow-up of 245 days and no explicitly defined time origin for progression-free or overall survival.",
      "The publication contains internal inconsistencies between the abstract, Section 3.4, and Table 5 regarding grade 3 event counts (4 versus 6), pneumonitis grades, and the denominator used for adverse-event percentages (27 versus 38)."
    ],
    whatItMeans: "Real-world activity of trastuzumab deruxtecan was observed in heavily pretreated HER2-positive and HER2-low metastatic breast cancer including patients with brain metastases, though small numbers and reporting discrepancies limit precision.",
    cancers: ["breast-cancer"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11763754/" }
    ],
    asOf: "2026-12-20",
    tldr: "In a single-centre case series of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer, 63.6% of evaluable patients responded to trastuzumab deruxtecan with no grade 4 or 5 toxicities.",
    summary: "Lazaratos and colleagues reviewed 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan outside clinical trials at one Canadian centre. Responses were seen across HER2-positive, HER2-low, and brain-metastasis subgroups, with pneumonitis in four patients and no fatal toxicities reported."
  },
  {
    kind: "paper",
    id: "paper-campbell-ispy2-immune-biomarkers-2024",
    name: "Multi-platform biomarkers of response to an immune checkpoint inhibitor in the neoadjuvant I-SPY 2 trial for early-stage breast cancer.",
    pmid: "39510069",
    doi: "10.1016/j.xcrm.2024.101799",
    year: 2024,
    journal: "Cell Reports Medicine",
    authors: "Campbell MJ, Wolf DM, Yau C, et al.",
    paperType: "translational",
    studyRole: "biomarker-substudy",
    findings: [
      "In pretreatment biopsies from the I-SPY 2 pembrolizumab arm, tumours with low tumour-infiltrating lymphocytes (under 12.5%) had a 0% pathological complete response rate regardless of receptor subtype.",
      "Among tumours with high tumour-infiltrating lymphocytes, high colocalization of PD-1-positive cytotoxic T cells and PD-L1-positive cells was associated with pathological complete response rates of 69% in hormone receptor-positive, HER2-negative disease and 100% in triple-negative disease."
    ],
    caveats: [
      "All biomarker analyses were exploratory and hypothesis-generating within small adaptive trial arms (54 pembrolizumab patients evaluated by multiplex immunofluorescence).",
      "Concurrent chemotherapy controls lacked formalin-fixed paraffin-embedded tissue for multiplex immunofluorescence, so matched non-concurrent controls were used instead."
    ],
    whatItMeans: "Spatial colocalization of PD-1 and PD-L1 immune cells alongside lymphocyte infiltration may help identify early breast cancers most likely to respond to neoadjuvant pembrolizumab, pending independent validation.",
    cancers: ["breast-cancer", "tnbc"],
    trials: ["i-spy-2"],
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT01042379",
        url: "https://clinicaltrials.gov/study/NCT01042379",
        relation: "parent-trial"
      }
    ],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11604542/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01042379" }
    ],
    asOf: "2026-12-20",
    tldr: "In an exploratory I-SPY 2 biomarker substudy, higher tumour-infiltrating lymphocytes and spatial colocalization of PD-1 and PD-L1 cells were associated with higher pathological complete response rates to neoadjuvant pembrolizumab.",
    summary: "Campbell and colleagues profiled pretreatment biopsies from 250 HER2-negative early breast cancer patients in the I-SPY 2 trial (69 pembrolizumab plus chemotherapy, 181 control) using gene expression, reverse phase protein arrays, and multiplex immunofluorescence. Immune cell densities and spatial proximity between PD-1-positive T cells and PD-L1-positive cells stratified pathological complete response rates across triple-negative and hormone receptor-positive subtypes."
  }
];

export const trialsPool602: TrialInput[] = [
  {
    kind: "trial",
    id: "nct02853474",
    name: "EPIC (Early Palliative Integrated Care)",
    aka: ["EPIC-1511", "EPIC"],
    nct: "NCT02853474",
    phase: "3",
    status: "completed",
    yearReported: 2024,
    setting: "Metastatic upper gastrointestinal cancers (pancreatic, biliary tract, gastric/oesophagogastric junction, and oesophageal) treated with first-line chemotherapy",
    keyPapers: ["paper-epic-palliative-upper-gi-2024"],
    result: "Adding scheduled early palliative care visits to standard oncological care did not improve overall survival compared with standard oncological care alone (median 7.0 versus 8.6 months; stratified hazard ratio 1.04, 95% CI 0.86 to 1.26; P = 0.68).",
    cancers: ["pancreatic", "biliary-tract-cancer", "gastric", "esophageal"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11544378/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT02853474" }
    ],
    asOf: "2026-12-20",
    tldr: "EPIC was a French phase 3 randomised trial showing that scheduled early palliative care visits did not improve overall survival or quality of life in metastatic upper gastrointestinal cancer.",
    summary: "EPIC randomised 470 patients with metastatic upper gastrointestinal cancers across 19 French centres to monthly early palliative care visits integrated with standard oncological care versus standard oncological care alone. Overall survival, quality-of-life deterioration, and end-of-life care markers did not differ significantly between arms."
  }
];
