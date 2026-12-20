import type { PaperInput } from "@/lib/schema";

export const papersPool674: PaperInput[] = [
  {
    id: "paper-veliparib-carboplatin-paclitaxel-sqnsclc-jco-2021",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Veliparib in Combination With Platinum-Based Chemotherapy for First-Line Treatment of Advanced Squamous Cell Lung Cancer: A Randomized, Multicenter Phase III Study",
    journal: "Journal of Clinical Oncology",
    authors: "Ramalingam SS, Novello S, Guclu SZ, et al.",
    year: 2021,
    pmid: "34436928",
    doi: "10.1200/JCO.20.03318",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 970,
    cancers: ["nsclc"],
    drugs: ["veliparib", "carboplatin", "paclitaxel"],
    trials: [],
    registrations: [
      {
        id: "NCT02106546",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02106546",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8577684/",
      },
    ],
    tldr: "In a phase 3 trial of 970 patients with previously untreated advanced squamous non-small-cell lung cancer, adding veliparib to carboplatin and paclitaxel did not improve overall survival in the primary endpoint population of current smokers (hazard ratio 0.905, 95% CI 0.744 to 1.101; P = 0.266).",
    summary:
      "This double-blind, phase 3 randomised trial assigned 970 patients with untreated locally advanced or metastatic squamous non-small-cell lung cancer 1:1 to veliparib (n = 486) or placebo (n = 484) alongside carboplatin and paclitaxel for up to six cycles. The primary endpoint of overall survival in current smokers (57% of enrolled patients) was not met. Subsequent descriptive analyses on the final locked database examined intention-to-treat overall survival, progression-free survival, and an exploratory 52-gene expression classifier (LP52) in 360 biomarker-evaluable patients.",
    whatItMeans:
      "Adding veliparib to first-line carboplatin and paclitaxel did not show a survival benefit in current smokers with advanced squamous non-small-cell lung cancer, and overall adverse event rates were similar between arms. Exploratory LP52 biomarker findings require prospective validation.",
    caveats: [
      "The trial missed its primary endpoint of overall survival in current smokers (hazard ratio 0.905, 95% CI 0.744 to 1.101; P = 0.266); all intention-to-treat and biomarker analyses were descriptive or exploratory without multiplicity control.",
      "Biomarker LP52 status was evaluable in only 360 of 970 randomised patients (202 LP52-positive and 158 LP52-negative), with minor baseline imbalances in sex and performance status.",
      "Tables 1 and 2 are not machine-readable in the PMC JATS XML; all extracted figures come verbatim from the article text and abstract, so per-arm sample sizes for current smokers are not structured.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 47.1,
    },
    findings: [
      "In the primary endpoint analysis of current smokers (400 overall survival events; median follow-up 19.3 months with veliparib and 20.6 months with placebo), median overall survival was 11.9 versus 11.1 months (hazard ratio 0.905, 95% CI 0.744 to 1.101; P = 0.266).",
      "In descriptive final analyses of the intention-to-treat population (n = 970; median follow-up 47.1 and 49.8 months), median overall survival was 12.2 versus 11.2 months (hazard ratio 0.853, 95% CI 0.747 to 0.974; nominal P = 0.032), median progression-free survival was 5.6 months in both arms (hazard ratio 0.897, 95% CI 0.779 to 1.032; nominal P = 0.107), and objective response rate was 37% in both arms (180 of 486 versus 180 of 484).",
      "In exploratory biomarker subgroups (n = 360), overall survival hazard ratio was 0.66 (95% CI 0.49 to 0.89; median 14.0 versus 9.6 months) in LP52-positive patients (n = 202) and 1.33 (95% CI 0.95 to 1.86; median 11.0 versus 14.4 months) in LP52-negative patients (n = 158).",
      "Grade 3 or higher adverse events occurred in 60% of veliparib patients versus 58% of placebo patients, and adverse events led to discontinuation of veliparib or placebo in 21% versus 23%.",
    ],
  },
  {
    id: "paper-quazar-aml-001-ae-management-jho-2021",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Management of adverse events in patients with acute myeloid leukemia in remission receiving oral azacitidine: experience from the phase 3 randomized QUAZAR AML-001 trial",
    journal: "Journal of Hematology & Oncology",
    authors: "Ravandi F, Döhner H, Wei AH, et al.",
    year: 2021,
    pmid: "34454540",
    doi: "10.1186/s13045-021-01142-x",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 469,
    cancers: ["aml"],
    drugs: ["azacitidine"],
    trials: ["quazar-aml-001"],
    registrations: [
      {
        id: "NCT01757535",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01757535",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8401338/",
      },
    ],
    tldr: "In the QUAZAR AML-001 safety population (n = 469), oral azacitidine maintenance caused mostly low-grade gastrointestinal events and grade 3 to 4 cytopenias (neutropenia in 41% versus 24% with placebo), with permanent discontinuation for adverse events in 13% versus 4%.",
    summary:
      "This secondary safety analysis of the phase 3 randomised QUAZAR AML-001 trial details the frequency, timing, severity, and supportive management of gastrointestinal, hematologic, and infectious adverse events among 469 safety-evaluable patients (236 oral azacitidine, 233 placebo) with acute myeloid leukaemia in first remission who were not transplant candidates.",
    whatItMeans:
      "Gastrointestinal events peaked in the first two cycles and were usually grade 1 or 2, while grade 3 or 4 adverse events were mainly neutropenia, thrombocytopenia, and anaemia. Most adverse events were managed with antiemetics, blood count monitoring, and dosing modifications rather than permanent discontinuation.",
    caveats: [
      "Median treatment exposure was twice as long in the oral azacitidine arm (12 cycles, range 1 to 80) as in the placebo arm (6 cycles, range 1 to 73), which increases cumulative unadjusted adverse event incidence in the active arm.",
      "Safety analyses are descriptive without formal hypothesis testing between arms.",
      "This extraction covers the main article and Tables 2 and 3; supplementary material (13045_2021_1142_MOESM1_ESM.docx) is outside its scope.",
    ],
    findings: [
      "At least one grade 3 or 4 adverse event occurred in 169 of 236 (72%) oral azacitidine patients versus 147 of 233 (63%) placebo patients; permanent discontinuation due to adverse events occurred in 31 of 236 (13%) versus 10 of 233 (4%).",
      "Gastrointestinal adverse events occurred in 215 of 236 (91%) oral azacitidine patients versus 62% with placebo, most commonly nausea (65% versus 24%), vomiting (60% versus 10%), and diarrhoea (50% versus 21%), with grade 3 or 4 rates of 3%, 3%, and 5% on oral azacitidine.",
      "Hematologic adverse events occurred in 155 of 236 (66%) oral azacitidine patients versus 110 of 233 (47%) placebo patients, including grade 3 or 4 neutropenia in 97 of 236 (41%) versus 55 of 233 (24%), thrombocytopenia in 53 of 236 (22%) versus 50 of 233 (21%), and anaemia in 33 of 236 (14%) versus 30 of 233 (13%).",
      "Infections occurred in 62% versus 53% of patients (serious infections in 17% versus 8%), and any-cause hospitalisation occurred in 46% versus 51%.",
    ],
  },
  {
    id: "paper-monaleesa-7-ctdna-biomarker-jcopo-2021",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Genomic Profiling of Premenopausal HR+ and HER2– Metastatic Breast Cancer by Circulating Tumor DNA and Association of Genetic Alterations With Therapeutic Response to Endocrine Therapy and Ribociclib",
    journal: "JCO Precision Oncology",
    authors: "Bardia A, Su F, Solovieff N, et al.",
    year: 2021,
    pmid: "34504990",
    doi: "10.1200/PO.20.00445",
    paperType: "rct",
    studyRole: "biomarker-substudy",
    participants: 489,
    cancers: ["breast-cancer"],
    drugs: ["ribociclib"],
    trials: ["monaleesa-7"],
    registrations: [
      {
        id: "NCT02278120",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02278120",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8423397/",
      },
      {
        label: "Erratum (PMID 36996379, full text unavailable in PMC XML)",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10530729/",
      },
    ],
    tldr: "In an exploratory baseline circulating tumour DNA analysis of 489 patients from MONALEESA-7, ribociclib plus endocrine therapy showed lower progression-free survival hazard ratios than placebo across wild-type and altered PIK3CA, TP53, CCND1, GATA3, MYC, receptor tyrosine kinase, and Chr8p11.23 subgroups, while several alterations were associated with shorter median progression-free survival.",
    summary:
      "Baseline plasma circulating tumour DNA from 565 of 672 randomised premenopausal or perimenopausal women in the phase 3 MONALEESA-7 trial was sequenced with a targeted next-generation sequencing panel; 489 patients had at least one detected genetic alteration and formed the biomarker population. Exploratory stratified Cox models evaluated progression-free survival with ribociclib versus placebo across genes altered in at least 8% of patients.",
    whatItMeans:
      "In premenopausal hormone receptor-positive, HER2-negative advanced breast cancer, baseline circulating tumour DNA alterations such as TP53, CCND1, MYC, receptor tyrosine kinases, and Chr8p11.23 were associated with shorter progression-free survival overall, but progression-free survival hazard ratios favoured ribociclib across both altered and wild-type groups.",
    caveats: [
      "This is an exploratory biomarker analysis restricted to 489 of 672 randomised patients who had at least one detected circulating tumour DNA alteration (excluding 76 sequenced patients with zero detected alterations and 107 without baseline sequencing), without multiplicity adjustment.",
      "Per-arm subgroup sample sizes and event counts are shown only in non-machine-readable figures and Table 1; all extracted hazard ratios and medians come verbatim from the article text.",
      "An erratum was published in JCO Precision Oncology (PMID 36996379, DOI 10.1200/PO.23.00102, PMC10530729), but its body text could not be read from PMC XML.",
    ],
    findings: [
      "PIK3CA was altered in 139 of 489 (28%) patients; progression-free survival hazard ratios for ribociclib versus placebo were 0.45 (95% CI 0.33 to 0.62) in wild-type and 0.57 (95% CI 0.36 to 0.90) in altered PIK3CA (interaction P = 0.09).",
      "CCND1 was altered in 48 of 489 (10%) patients; progression-free survival hazard ratios were 0.21 (95% CI 0.08 to 0.54) in altered versus 0.52 (95% CI 0.39 to 0.68) in wild-type CCND1 (gene-treatment interaction P = 0.047).",
      "Progression-free survival hazard ratios favoured ribociclib in altered and wild-type TP53 (0.47 versus 0.48; P = 0.98), GATA3 (0.18 versus 0.52; P = 0.17), receptor tyrosine kinases (0.26 versus 0.50; P = 0.11), and Chr8p11.23 (0.51 versus 0.47; P = 0.75); in altered MYC (n = 39) the confidence interval crossed 1 (HR 0.57, 95% CI 0.25 to 1.31; interaction P = 0.67).",
    ],
  },
  {
    id: "paper-alcanza-final-data-blood-adv-2021",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Randomized phase 3 ALCANZA study of brentuximab vedotin vs physician’s choice in cutaneous T-cell lymphoma: final data",
    journal: "Blood Advances",
    authors: "Horwitz SM, Scarisbrick JJ, Dummer R, et al.",
    year: 2021,
    pmid: "34507350",
    doi: "10.1182/bloodadvances.2021004710",
    paperType: "rct",
    studyRole: "updated-analysis",
    participants: 128,
    cancers: ["cutaneous-t-cell-lymphoma"],
    drugs: ["brentuximab-vedotin", "methotrexate", "bexarotene"],
    trials: ["alcanza"],
    registrations: [
      {
        id: "NCT01578499",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01578499",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9153035/",
      },
      {
        label: "Erratum (cutoff date and Table 1 footnote placement, PMID 38743412)",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11116995/",
      },
    ],
    tldr: "At a median follow-up of 45.9 months in the phase 3 ALCANZA trial (n = 128), brentuximab vedotin sustained higher durable responses lasting at least four months (54.7% versus 12.5%; P < 0.001) and longer progression-free survival (16.7 versus 3.5 months; HR 0.38) than physician’s choice in CD30-positive cutaneous T-cell lymphoma, while 86% of brentuximab-associated peripheral neuropathy cases resolved or improved.",
    summary:
      "This final analysis of the randomised phase 3 ALCANZA trial reports long-term efficacy and peripheral neuropathy resolution at a median follow-up of 45.9 months (data cutoff 28 September 2018) among 128 intention-to-treat adults with previously treated CD30-positive mycosis fungoides or primary cutaneous anaplastic large-cell lymphoma assigned 1:1 to brentuximab vedotin (n = 64) or physician’s choice of methotrexate or bexarotene (n = 64).",
    whatItMeans:
      "Final ALCANZA data confirm durable response, progression-free survival, and time-to-next-treatment advantages for brentuximab vedotin across both mycosis fungoides and primary cutaneous anaplastic large-cell lymphoma, with most peripheral neuropathy resolving or improving to grade 1 or 2. Overall survival did not differ significantly, confounded by 69% crossover to subsequent brentuximab vedotin in the control arm.",
    caveats: [
      "Following adjudication after the primary 31 May 2016 cutoff (Lancet 2017, PMID 28600132), 1 brentuximab vedotin patient was reclassified as not achieving ORR4, changing ORR4 from 36 of 64 (56.3%) to 35 of 64 (54.7%).",
      "Overall survival was not a prespecified endpoint and interpretation is limited because 69% of patients in the physician’s choice arm subsequently received brentuximab vedotin.",
      "Subgroup analyses by disease subtype (mycosis fungoides versus primary cutaneous anaplastic large-cell lymphoma) and stage were descriptive only.",
      "An erratum (PMID 38743412, PMC11116995, DOI 10.1182/bloodadvances.2024012976) corrected the final data cutoff date in the Introduction to 28 September 2018 (not 2019) and moved Table 1 footnote † (median OS follow-up 48.4 months in the brentuximab vedotin arm) from median PFS to the 3-year OS rate.",
      "This extraction covers the main article and Tables 1, 3, and 4; supplementary material (advancesADV2021004710-suppl1.pdf) is outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 45.9,
      dataCutoff: "2018-09-28",
    },
    findings: [
      "Independent review ORR4 (primary endpoint) was 35 of 64 (54.7%) with brentuximab vedotin versus 8 of 64 (12.5%) with physician’s choice (P < 0.001); overall response rate was 42 of 64 (65.6%) versus 13 of 64 (20.3%; P < 0.001) and complete response was 11 of 64 (17.2%) versus 1 of 64 (1.6%; P = 0.002).",
      "Median progression-free survival per independent review (median follow-up 36.8 months) was 16.7 versus 3.5 months (hazard ratio 0.38, 95% CI 0.25 to 0.58; P < 0.001); median time to next treatment (median follow-up 37.3 months) was 14.2 versus 5.6 months (hazard ratio 0.27, 95% CI 0.17 to 0.42; P < 0.001).",
      "Three-year overall survival was 64.4% versus 61.9% (23 versus 25 deaths; hazard ratio 0.75, 95% CI 0.42 to 1.32; P = 0.310).",
      "Peripheral neuropathy occurred in 44 of 66 (67%) brentuximab vedotin patients versus 4 of 62 (6%) physician’s choice patients; by final cutoff, 38 of 44 (86%) brentuximab vedotin patients had complete resolution (26 of 44) or improvement to grade 1 or 2 (12 of 44), and 9 of 66 (14%) permanently discontinued brentuximab vedotin for peripheral neuropathy.",
    ],
  },
];
