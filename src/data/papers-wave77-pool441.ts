import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-17";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

const elliottId = "paper-elliott-sv-ctdna-early-breast-cancer-ccr-2025";
const seagerId = "paper-seager-tnbc-chemoimmunotherapy-immune-factors-jpm-2024";

/**
 * Two open-access early breast cancer papers read in full from PubMed Central JATS XML for pool 441
 * (wave 2026-12-w77). Identifiers were resolved through NCBI PubMed (esummary/efetch) and Crossref
 * before use, summaries reproduce the indexed PubMed abstracts verbatim, and every extracted figure
 * sits in src/data/paper-results-fulltext-pool441-w77-2026-12.json.
 */
export const papersWave77Pool441: PaperInput[] = [
  p({
    id: elliottId,
    name: "Ultrasensitive Detection and Monitoring of Circulating Tumor DNA Using Structural Variants in Early-Stage Breast Cancer",
    aka: [
      "Elliott structural-variant ctDNA early breast cancer cohort",
      "Pathlight SV ctDNA validation in early-stage breast cancer",
    ],
    tldr: "In a retrospective Princess Margaret Cancer Centre cohort of 100 women receiving neoadjuvant therapy for early-stage breast cancer, a tumour-informed structural-variant digital PCR blood test detected circulating tumour DNA before treatment in 91 of 95 participants (96%) and before clinical relapse in all evaluable distant recurrences, with a median lead time of 417 days. No local recurrence was detected, and the study did not test whether acting on ctDNA improves survival.",
    summary: "PURPOSE: The detection of circulating tumor DNA (ctDNA) after curative-intent therapy in early-stage breast cancer is highly prognostic of disease recurrence. Current ctDNA assays, mainly targeting single-nucleotide variants, vary in sensitivity and specificity. Although increasing the number of single-nucleotide variants in tumor-informed assays improves sensitivity, structural variants (SV) may achieve similar or better sensitivity without compromising specificity. SVs occur across all cancers, linked to genomic instability and tumorigenesis, with unique tumor- and patient-specific breakpoints occurring throughout the genome. SVs in breast cancer are underexplored, and their potential for ctDNA detection and monitoring has not been fully evaluated.\n\nEXPERIMENTAL DESIGN: We retrospectively analyzed a tumor-informed SV-based ctDNA assay in a cohort of patients with early-stage breast cancer (n = 100, 568 timepoints) receiving neoadjuvant systemic therapy, evaluating ctDNA dynamics and lead times to clinical recurrence in the postoperative period.\n\nRESULTS: ctDNA was detected in 96% (91/95) of participants at baseline with a median variant allele frequency of 0.15% (range: 0.0011%-38.7%); of these, 10% (9/91) had a variant allele frequency <0.01%. ctDNA detection at cycle 2 (C2) of neoadjuvant therapy was associated with a higher likelihood of distant recurrence (log-rank P = 0.047) and enhanced residual cancer burden prognostication (log-rank P = 0.041). ctDNA was detected prior to distant recurrence in all cases (100% sensitivity) with a median lead time of 417 days (range: 4-1,931 days).\n\nCONCLUSIONS: These results demonstrate the clinical validity of ultrasensitive ctDNA detection and monitoring using SVs. Prospective trials are required to evaluate ctDNA-guided treatment strategies.",
    journal: "Clinical Cancer Research",
    year: 2025,
    doi: "10.1158/1078-0432.CCR-24-3472",
    pmid: "39785866",
    authors: "Elliott MJ, Howarth K, Main S, Fuentes Antrás J, Echelard P, Dou A, Amir E, Nadler MB, Shah E, Yu C, Bratman S, Bird T, Roh J, de Bruin EC, Rushton C, Chen Y, Gladchuk S, George AM, Birkeälv S, Alcaide M, Oton L, Putcha G, Woodhouse S, Bedard PL, Siu LL, Berman HK, Cescon DW.",
    paperType: "translational",
    studyRole: "primary-report",
    changedPractice: false,
    participants: 100,
    analysisTiming: {
      dataCutoff: "2024-09-30",
      additionalFollowUp: [
        {
          statistic: "median",
          value: 3.3,
          unit: "years",
          spread: { type: "range", lower: 0.5, upper: 7.7 },
          population: "All 100 participants in the early-stage breast cancer clinical validation cohort",
          source: {
            location: "Results › Participant characteristics",
            text: "The median follow-up time from baseline blood collection was 3.3 years (range: 0.5–7.7 years).",
          },
        },
      ],
    },
    cohorts: [
      {
        name: "Genomics England 100,000 Genomes Project pan-cancer somatic SV cohort",
        role: "discovery",
        from: "National Genomic Research Library v5.1 / release v18",
        n: 16247,
        dataType: "Paired tumour-normal whole-genome sequencing",
        subgroups: [
          { label: "Breast cancer (all)", n: 3009 },
          { label: "Breast cancer with ER and HER2 status", n: 1180 },
        ],
      },
      {
        name: "Princess Margaret Cancer Centre / LIBERATE early-stage breast cancer clinical validation cohort",
        role: "validation",
        from: "LIBERATE (NCT03702309) and institutional serial biobanking",
        accession: "EGAS50000000799",
        repository: "EGA",
        n: 100,
        period: "October 2016 to March 2024",
        setting: "Neoadjuvant systemic therapy for stage I to III breast cancer",
        dataType: "Tumour-only WGS fingerprint design and longitudinal plasma SV multiplex dPCR (568 timepoints)",
        subgroups: [
          { label: "Triple-negative breast cancer", n: 28 },
          { label: "ER-positive / HER2-negative breast cancer", n: 33 },
          { label: "HER2-positive breast cancer", n: 39 },
        ],
      },
    ],
    sampleFlow: [
      {
        stage: "Early-stage breast cancer participants whose tumour specimens underwent SV assay preparation",
        n: 111,
        excluded: [
          { reason: "Failed assay design because fewer than 4 structural variants were detected (4 ER-positive, 1 HER2-positive, 1 TNBC)", n: 6 },
        ],
      },
      {
        stage: "Participants with successfully designed tumour-informed SV fingerprints (95%)",
        n: 105,
        excluded: [
          { reason: "Developed metastatic disease early in treatment course on chart review", n: 4 },
          { reason: "Had only adjuvant plasma samples collected (none with detectable ctDNA)", n: 1 },
        ],
      },
      {
        stage: "Primary evaluable early-stage breast cancer clinical validation cohort",
        n: 100,
      },
    ],
    findings: [
      "Analytical validation of the Pathlight SV digital PCR assay gave a 95% limit of detection of 0.00052% (5 parts per million) at 70 ng DNA input and 0.00011% (1.1 parts per million) at 300 ng input, with 100% analytical specificity (0 false positives across 434 cancer-free donor cfDNA and buffy coat samples and 5,268 SVs).",
      "Baseline pre-treatment ctDNA was detected in 91 of 95 participants (96%) at a median variant allele frequency of 0.15% (range 0.0011% to 38.7%), with similar detection across triple-negative (23 of 24; 96.0%), ER-positive (30 of 32; 94.0%) and HER2-positive (38 of 39; 97.4%) subtypes.",
      "Failure to clear ctDNA prior to cycle 2 (log-rank P = 0.047) and at mid-neoadjuvant therapy (hazard ratio 3.13, 95% CI 1.24 to 7.90; P = 0.033) was associated with shorter distant recurrence-free interval, and combining ctDNA with residual cancer burden improved separation (pre-cycle 2 P = 0.041; mid-neoadjuvant P = 0.027).",
      "Postoperative landmark ctDNA detection (5 of 34; 14.7%) carried a recurrence hazard ratio of 7.37 (95% CI 1.09 to 49.79; P = 0.0002), and any postoperative or follow-up ctDNA detection carried an invasive disease-free interval hazard ratio of 43.60 (95% CI 12.2 to 156.2; P < 0.0001), preceding all evaluable distant recurrences by a median lead time of 417 days (range 4 to 1,931 days).",
    ],
    whatItMeans: "Tracking tumour-specific structural rearrangements with digital PCR detected circulating tumour DNA in nearly all patients before neoadjuvant therapy across all three breast cancer subtypes and identified impending distant relapse well before clinical scans. Because this was a single-centre retrospective study in which results were not returned to clinicians, it establishes prognostic clinical validity rather than proof that acting on a positive test improves survival.",
    caveats: [
      "Retrospective single-centre cohort (n = 100) enrolled partly during the COVID-19 pandemic with sparse follow-up blood draws, short median follow-up for ER-positive breast cancer (2.9 years), and no adjustment for multiple testing or clinical confounders.",
      "The abstract states ctDNA was detected prior to distant recurrence in all cases (100% sensitivity), whereas Results reports 24 recurrences (22 distant and 2 local), of which only 19 had evaluable postoperative or follow-up plasma samples; neither of the 2 local recurrences was detected by ctDNA.",
      "Baseline Nottingham grade 3 prevalence is printed inconsistently: Results prose states 64%, whereas Table 1 lists 74 of 100 participants (74.0%) as grade 3 and 26 (26.0%) as grade 2. Several Table 1 subgroup percentages for TNBC (n = 28) and ER-positive disease (n = 33) also show rounding mismatches against printed counts.",
      "The binary postoperative or follow-up ctDNA hazard ratio for invasive disease-free interval (43.60) and log-rank test for distant recurrence-free interval combine detection at any surveillance visit rather than a fixed landmark or time-dependent covariate, and one baseline-negative participant had a positive follow-up test (VAF 0.004%) with 342 days of follow-up and no clinical recurrence at cutoff.",
      "Many participants were treated before routine adoption of neoadjuvant chemoimmunotherapy in triple-negative disease and adjuvant CDK4/6 inhibitors in ER-positive disease, and tumour-informed WGS fingerprint design requires 2 to 3 weeks before the first result.",
    ],
    cancers: ["breast-cancer", "tnbc", "breast-hr-positive", "breast-her2-positive"],
    drugs: ["foundationone-mrd"],
    journals: ["clinical-cancer-research"],
    technologies: ["mrd-testing", "liquid-biopsy", "wes-wgs"],
    terms: ["ctdna", "mrd", "tumour-informed-assay"],
    institutions: ["princess-margaret"],
    companies: ["astrazeneca"],
    people: ["lillian-siu"],
    links: [
      doi("Clinical Cancer Research 2025", "10.1158/1078-0432.CCR-24-3472"),
      pubmed("39785866"),
      pmc("PMC11994999"),
      { label: "ClinicalTrials.gov (LIBERATE, NCT03702309)", url: "https://clinicaltrials.gov/study/NCT03702309" },
    ],
    tags: ["europepmc-ingest", "ctdna", "mrd", "prognostic"],
    related: [seagerId],
  }),
  p({
    id: seagerId,
    name: "Immunologic Factors Associated with Differential Response to Neoadjuvant Chemoimmunotherapy in Triple-Negative Breast Cancer",
    aka: [
      "Seager TNBC neoadjuvant chemoimmunotherapy immune profiling cohort",
      "Roswell Park matched TNBC NAC vs NAC+I RNA-seq study",
    ],
    tldr: "In a small retrospective matched series of 22 women with stage I to III triple-negative breast cancer, pathological complete response was 75.0% (6 of 8) with neoadjuvant chemotherapy plus pembrolizumab and 71.4% (10 of 14) with chemotherapy alone (P = 1). RNA sequencing of 395 immune genes identified non-overlapping differentially expressed genes in each group, but the small non-randomised cohort had baseline PD-L1 and carboplatin imbalances and did not test treatment-by-biomarker interaction.",
    summary: "Background: KEYNOTE-522 resulted in FDA approval of the immune checkpoint inhibitor pembrolizumab in combination with neoadjuvant chemotherapy for patients with early-stage, high-risk, triple-negative breast cancer (TNBC). Unfortunately, pembrolizumab is associated with several immune-related adverse events (irAEs). We aimed to identify potential tumor microenvironment (TME) biomarkers which could predict patients who may attain pathological complete response (pCR) with chemotherapy alone and be spared the use of anti-PD-1 immunotherapy. Methods: Comprehensive immune profiling, including RNA-seq gene expression assessment of 395 immune genes, was performed on matched FFPE tumor samples from 22 stage I-III TNBC patients (14 patients treated with neoadjuvant chemotherapy alone (NAC) and 8 treated with neoadjuvant chemotherapy combined with pembrolizumab (NAC+I)). Results: Differential gene expression analysis revealed that in the NAC group, IL12B and IL13 were both significantly associated with pCR. In the NAC+I group, LCK and TP63 were significantly associated with pCR. Patients in both treatment groups exhibiting pCR tended to have greater tumor inflammation than non-pCR patients. In the NAC+I group, patients with pCR tended to have greater cell proliferation and higher PD-L1 expression, while in the NAC group, patients with pCR tended to have lower cancer testis antigen expression. Additionally, the NAC+I group trended toward a lower relative dose intensity averaged across all chemotherapy drugs, suggesting that more dose reductions or treatment delays occurred in the NAC+I group than the NAC group. Conclusions: A comprehensive understanding of immunologic factors could potentially predict pCR to chemotherapy alone, enabling the avoidance of the unnecessary treatment of these patients with checkpoint inhibitors.",
    journal: "Journal of Personalized Medicine",
    year: 2024,
    doi: "10.3390/jpm14050481",
    pmid: "38793063",
    authors: "Seager RJ, Ko H, Pabla S, Senosain MF, Kalinski P, Van Roey E, Gao S, Strickland KC, Previs RA, Nesline MK, Hastings S, Zhang S, Conroy JM, Jensen TJ, Eisenberg M, Caveney B, Severson EA, Ramkissoon S, Gandhi S.",
    paperType: "translational",
    studyRole: "primary-report",
    changedPractice: false,
    participants: 22,
    cohorts: [
      {
        name: "Age- and stage-matched stage I to III TNBC pre-treatment FFPE immune-profiling cohort (BDR 162722)",
        role: "study-cohort",
        n: 22,
        setting: "Neoadjuvant chemotherapy with or without pembrolizumab for stage I to III triple-negative breast cancer",
        dataType: "Targeted RNA sequencing of 395 immune genes (Ion Torrent S5XL) and Illumina TSO500 genomic profiling",
        subgroups: [
          { label: "Neoadjuvant chemotherapy alone (NAC)", n: 14 },
          { label: "Neoadjuvant chemotherapy plus pembrolizumab (NAC+I)", n: 8 },
        ],
      },
    ],
    findings: [
      "Across all 22 women with stage I to III triple-negative breast cancer, pathological complete response (ypT0/Tis ypN0) occurred in 16 of 22 (72.7%), with 6 of 8 (75.0%) in the neoadjuvant chemotherapy plus pembrolizumab group and 10 of 14 (71.4%) in the chemotherapy-alone group (Fisher exact P = 1).",
      "Baseline RNA-seq PD-L1 expression was significantly higher in the pembrolizumab group than in the chemotherapy-alone group (mean percentile rank 61.5 versus 31; Wilcoxon rank-sum P = 0.04), whereas tumour immunogenic score (P = 0.3), cell proliferation (P = 0.3) and cancer testis antigen burden (P = 0.81) did not differ significantly at baseline.",
      "Within-group differential expression across 395 immune genes (fold change > 2, unadjusted P < 0.05) yielded non-overlapping lists: IL12B and IL13 (both fold change > 10) plus ADGRE5 were higher in pCR under chemotherapy alone, while LCK and TP63 (both fold change > 10) and 14 other genes were higher in pCR under chemotherapy plus pembrolizumab.",
      "Mean relative dose intensity trended lower in the pembrolizumab group than in the chemotherapy-alone group for doxorubicin (67 versus 91.5) and cyclophosphamide (69.1 versus 89.7), with no statistically significant difference reported.",
    ],
    whatItMeans: "This exploratory 22-patient immune-profiling study generates hypotheses about tumour microenvironment genes linked to pathological complete response with or without pembrolizumab. It is far too small, non-randomised and confounded by baseline PD-L1 and carboplatin differences to guide whether any patient can omit pembrolizumab.",
    caveats: [
      "Very small retrospective non-randomised cohort (n = 22 total: 8 NAC+I with only 2 non-pCR, and 14 NAC with only 4 non-pCR); matching was imperfect (a stage I and a stage III NAC+I patient were matched to stage II controls) and groups were imbalanced on race (87.5% vs 28.6% White), carboplatin exposure (only 2 of 14 NAC patients received carboplatin) and baseline RNA-seq PD-L1 (mean 61.5 vs 31, P = 0.04).",
      "The paper frames candidate genes and tumour microenvironment signatures as potential predictive biomarkers, but tested differential expression separately within each treatment group (395 genes with unadjusted Wald P < 0.05 and no stated multiple-testing correction) without any biomarker-by-treatment interaction test or external validation.",
      "Overall survival and recurrence-free survival are described only as showing no significant difference between treatment groups, with no follow-up duration, event counts, hazard ratios, Kaplan-Meier estimates or p-values printed.",
      "Table 1 swaps the overall-cohort BMI category counts relative to the arm columns: it prints 8 (36.4%) with BMI below 30 kg/m^2 and 14 (63.6%) with BMI 30 kg/m^2 or higher for all patients, whereas the NAC and NAC+I columns sum to 14 (8 + 6) below 30 kg/m^2 and 8 (6 + 2) at 30 kg/m^2 or higher. Native American and No Data race shares are also printed as 4.6% for 1 of 22 (exact 4.5%).",
    ],
    cancers: ["tnbc", "breast-cancer"],
    drugs: ["pembrolizumab", "doxorubicin", "cyclophosphamide", "paclitaxel", "carboplatin"],
    technologies: ["rna-seq"],
    terms: ["pcr"],
    institutions: ["roswell-park", "duke-cancer-institute", "wake-forest-cancer"],
    companies: ["labcorp"],
    links: [
      doi("Journal of Personalized Medicine 2024", "10.3390/jpm14050481"),
      pubmed("38793063"),
      pmc("PMC11122407"),
    ],
    tags: ["europepmc-ingest", "biomarker", "immunotherapy", "tnbc"],
    related: [elliottId],
  }),
];
