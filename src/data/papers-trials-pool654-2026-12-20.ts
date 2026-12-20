import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const fullText = (id: string) => ({ label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

export const trialsPool654: TrialInput[] = [
  {
    kind: "trial",
    id: "real3",
    name: "REAL3",
    nct: "NCT00824785",
    asOf,
    phase: "3",
    status: "negative",
    design: "superiority",
    sponsor: "Royal Marsden NHS Foundation Trust",
    yearReported: 2013,
    enrolled: 553,
    enrolledBasis: "randomised",
    cancers: ["gastric"],
    drugs: ["epirubicin", "oxaliplatin", "capecitabine", "panitumumab"],
    keyPapers: ["paper-smyth-real3-egfr-cn-gut-2021"],
    setting: "Previously untreated locally advanced or metastatic oesophagogastric adenocarcinoma: first-line epirubicin, oxaliplatin and capecitabine (EOX) with or without panitumumab",
    tldr: "Adding panitumumab to EOX chemotherapy worsened overall survival in advanced oesophagogastric adenocarcinoma, and a subsequent EGFR copy-number substudy found no benefit even in EGFR-amplified tumours.",
    summary: "The phase 3 REAL3 trial randomly assigned 553 people with locally advanced or metastatic oesophagogastric cancer to first-line EOX chemotherapy alone or modified-dose EOX plus panitumumab.",
    result: "In the parent trial, EOX plus panitumumab was associated with inferior overall survival compared with EOX alone (hazard ratio 1.37, 95% confidence interval 1.07 to 1.76; p = 0.013).",
    links: [registry("NCT00824785"), fullText("PMC8355876")],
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

const maiaPro = publication("33326255", "PMC8078427", "10.1200/JCO.20.01370", "maia", "NCT02252172", 2021, "secondary-analysis");

export const papersPool654: PaperInput[] = [
  {
    ...publication("33199443", "PMC8355876", "10.1136/gutjnl-2020-322658", "real3", "NCT00824785", 2021, "biomarker-substudy"),
    id: "paper-smyth-real3-egfr-cn-gut-2021",
    name: "EGFR amplification and outcome in REAL3 for advanced gastro-oesophageal cancer",
    authors: "Smyth EC, Vlachogiannis G, Hedayat S, et al.",
    journal: "Gut",
    cancers: ["gastric"],
    drugs: ["epirubicin", "oxaliplatin", "capecitabine", "panitumumab"],
    participants: 474,
    tldr: "In the REAL3 biomarker substudy, EGFR amplification in tissue or cell-free DNA was associated with numerically shorter survival, and adding panitumumab to EOX did not benefit EGFR-amplified tumours.",
    summary: "Pretreatment tumour tissue (n = 250 by ddPCR; n = 114 by FISH) and plasma cell-free DNA (n = 354 by ddPCR) from 474 of 553 REAL3 participants (85.7%) were analysed for EGFR copy number alongside patient-derived organoid experiments modelling epirubicin plus anti-EGFR antagonism.",
    findings: [
      "Tissue ddPCR matched FISH with 98% concordance across 107 paired samples (sensitivity 1, specificity 0.97).",
      "In 250 patients with tissue ddPCR, EGFR amplification (ratio >= 2) showed median progression-free survival of 4.57 versus 6.41 months (hazard ratio 1.30, 95% confidence interval 0.78 to 2.16; p = 0.32) and median overall survival of 9.74 versus 11.18 months (hazard ratio 1.28, 95% confidence interval 0.77 to 2.13; p = 0.35).",
      "Among EGFR-amplified cases across tissue and plasma, overall response rate was 50% with EOX plus panitumumab versus 78% with EOX alone, and 6-month progression-free survival was 39.8% versus 71.4%.",
    ],
    whatItMeans: "EGFR amplification did not identify a subgroup of advanced gastro-oesophageal adenocarcinoma patients who benefited from adding panitumumab to an epirubicin-containing regimen; organoid studies suggest antagonism between anti-EGFR antibodies and anthracyclines.",
    caveats: [
      "Only 250 of 553 REAL3 participants had pretreatment tissue available for ddPCR and only 17 had tissue EGFR amplification (ratio >= 2), limiting statistical power.",
      "The EOX plus panitumumab arm of REAL3 received dose-reduced oxaliplatin and capecitabine after a safety run-in, which confounds treatment-arm comparisons.",
    ],
  },
  {
    ...publication("33231285", "PMC8048589", "10.1002/ijc.33399", "keynote-042", "NCT02220894", 2021, "secondary-analysis"),
    id: "paper-wu-keynote042-china-ijc-2021",
    name: "KEYNOTE-042 China study: pembrolizumab versus chemotherapy in PD-L1-positive advanced NSCLC",
    authors: "Wu YL, Zhang L, Fan Y, et al.",
    journal: "International Journal of Cancer",
    cancers: ["nsclc"],
    drugs: ["pembrolizumab", "carboplatin", "paclitaxel", "pemetrexed"],
    participants: 262,
    analysisTiming: { dataCutoff: "2020-02-21" },
    registrations: [
      { id: "NCT02220894", registry: "ClinicalTrials.gov", url: registry("NCT02220894").url, relation: "parent-trial" },
      { id: "NCT03850444", registry: "ClinicalTrials.gov", url: registry("NCT03850444").url, relation: "sister-trial" },
    ],
    tldr: "In Chinese patients with previously untreated PD-L1-positive locally advanced or metastatic NSCLC without EGFR or ALK alterations, pembrolizumab lengthened overall survival and caused fewer severe treatment-related side effects than platinum chemotherapy.",
    summary: "This report pools 262 patients enrolled from mainland China in the global phase 3 KEYNOTE-042 trial (n = 92) and its identical China extension study (n = 170), randomly assigned to pembrolizumab (n = 128) or carboplatin plus paclitaxel or pemetrexed (n = 134), at a median follow-up of 33.0 months.",
    findings: [
      "Overall survival favoured pembrolizumab across all prespecified PD-L1 cut-points: TPS >= 50% hazard ratio 0.63 (95% confidence interval 0.43 to 0.94), TPS >= 20% hazard ratio 0.66 (95% confidence interval 0.47 to 0.92), and TPS >= 1% hazard ratio 0.67 (95% confidence interval 0.50 to 0.89).",
      "Progression-free survival hazard ratios were 0.84 (95% confidence interval 0.58 to 1.21) for TPS >= 50%, 0.95 (0.69 to 1.29) for TPS >= 20%, and 1.00 (0.76 to 1.31) for TPS >= 1%.",
      "Grade 3 to 5 treatment-related adverse events occurred in 25 of 128 patients (19.5%) receiving pembrolizumab versus 86 of 125 (68.8%) receiving chemotherapy.",
    ],
    whatItMeans: "Outcomes in Chinese patients mirror the global KEYNOTE-042 trial, supporting first-line pembrolizumab monotherapy as a less toxic alternative to platinum chemotherapy in PD-L1-positive advanced NSCLC without EGFR or ALK alterations.",
    caveats: [
      "The China cohort was not powered for formal hypothesis testing; no alpha was allocated and no multiplicity adjustments were applied.",
      "The trial was open label, and outcomes in the 22 patients who completed 35 cycles of pembrolizumab represent a post-randomisation completer subgroup.",
    ],
  },
  {
    ...publication("33231879", "PMC7983935", "10.1002/cncr.33321", "ino-vate", "NCT01564784", 2021, "pooled-analysis"),
    id: "paper-stock-inovate-ph-positive-all-cancer-2021",
    name: "Inotuzumab ozogamicin in Philadelphia chromosome-positive relapsed or refractory ALL (INO-VATE and Study 1010)",
    authors: "Stock W, Martinelli G, Stelljes M, et al.",
    journal: "Cancer",
    cancers: ["all-leukemia"],
    drugs: ["inotuzumab-ozogamicin"],
    participants: 65,
    analysisTiming: { dataCutoff: "2017-01-04" },
    registrations: [
      { id: "NCT01564784", registry: "ClinicalTrials.gov", url: registry("NCT01564784").url, relation: "parent-trial" },
      { id: "NCT01363297", registry: "ClinicalTrials.gov", url: registry("NCT01363297").url, relation: "sister-trial" },
    ],
    tldr: "In small post hoc analyses of Philadelphia chromosome-positive relapsed or refractory ALL from INO-VATE and Study 1010, inotuzumab ozogamicin produced higher MRD-negative remission and transplant rates than standard chemotherapy, without improving overall survival.",
    summary: "This post hoc analysis evaluated 49 adults with Ph+ relapsed or refractory ALL randomly assigned to inotuzumab ozogamicin (n = 22) or standard chemotherapy (n = 27) in phase 3 INO-VATE (Study 1022) and 16 Ph+ patients treated with inotuzumab ozogamicin in phase 1/2 Study 1010.",
    findings: [
      "In Study 1022, complete remission or complete remission with incomplete haematologic recovery occurred in 16 of 22 patients (72.7%) with inotuzumab ozogamicin versus 15 of 27 (55.6%) with standard chemotherapy (p = 0.1075), and MRD negativity among responders was 13 of 16 (81.3%) versus 5 of 15 (33.3%; p = 0.009).",
      "More Study 1022 patients proceeded to stem cell transplantation after inotuzumab ozogamicin (9 of 22, 41%) than after standard chemotherapy (5 of 27, 19%), yet median overall survival did not differ (8.7 versus 8.4 months; hazard ratio 1.17, 95% confidence interval 0.64 to 2.14; p = 0.6912).",
      "Veno-occlusive liver disease occurred in 2 of 22 Ph+ inotuzumab recipients (9%) in Study 1022 (both after transplant) and 2 of 16 (13%) in Study 1010, including one fatal post-transplant event.",
    ],
    whatItMeans: "Inotuzumab ozogamicin can achieve deep MRD-negative remissions and bridge more patients with Ph+ relapsed or refractory ALL to transplant, but small subgroup numbers, post-study TKI use and post-transplant liver toxicity leave overall survival benefit unproven.",
    caveats: [
      "Neither Study 1022 nor Study 1010 was designed or powered specifically for Ph+ ALL, and Study 1022 did not stratify randomisation by Ph+ status.",
      "Concurrent tyrosine kinase inhibitors were prohibited during study treatment, and more patients in the standard chemotherapy arm received subsequent TKI induction or maintenance therapy, which can confound overall survival.",
      "Analyses stratified by whether patients underwent follow-up stem cell transplantation are post-randomisation comparisons subject to immortal-time and selection bias.",
    ],
  },
  {
    ...maiaPro,
    links: [...maiaPro.links, { label: "Correction to Figure 1C", url: "https://doi.org/10.1200/JCO-25-00558" }],
    id: "paper-perrot-maia-hrqol-jco-2021",
    name: "Health-related quality of life in transplant-ineligible newly diagnosed multiple myeloma in MAIA",
    authors: "Perrot A, Facon T, Plesner T, et al.",
    journal: "Journal of Clinical Oncology",
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab", "lenalidomide", "dexamethasone"],
    participants: 737,
    tldr: "In the phase 3 MAIA trial, adding daratumumab to lenalidomide and dexamethasone produced greater early improvements in global health status and pain scores and higher cycle 12 EQ-5D-5L visual analog scale scores than lenalidomide and dexamethasone alone.",
    summary: "MAIA randomly assigned 737 people with newly diagnosed multiple myeloma who were ineligible for transplant to D-Rd (368) or Rd (369). At a median follow-up of 28 months, the authors reported questionnaire results through cycle 12 for patients still on treatment. Completion exceeded 90% at baseline and 78% through cycle 12 in both groups.",
    findings: [
      "EORTC QLQ-C30 global health status least-squares mean change from baseline to cycle 3 was 4.5 points with D-Rd versus 1.5 points with Rd (nominal p = 0.0454), while median times to improvement (2.1 versus 3.1 months) and worsening (22.5 versus 21.1 months) did not differ significantly.",
      "EORTC QLQ-C30 pain score least-squares mean change from baseline to cycle 3 was -17.9 points with D-Rd versus -11.0 points with Rd (nominal p = 0.0007).",
      "EQ-5D-5L visual analog scale least-squares mean change from baseline to cycle 12 was 10.1 points with D-Rd versus 4.9 points with Rd (nominal p = 0.0002).",
    ],
    whatItMeans: "Adding daratumumab to lenalidomide and dexamethasone did not worsen quality of life and was associated with faster pain relief and modestly better global health status during the first year of treatment.",
    caveats: [
      "MAIA was open label, so participants knew their treatment assignment when completing quality-of-life questionnaires, and no adjustments were made for multiplicity (all p values are nominal).",
      "Data are reported only through cycle 12 while on treatment because of declining compliance and limited follow-up past that time point.",
      "The journal corrected Figure 1C (PMID 40138624). The difference in EQ-5D-5L visual analog scale scores at cycle 3 was not statistically significant. The result reported here is for cycle 12. Only results verified in the article text are included because the tables are images.",
    ],
  },
];
