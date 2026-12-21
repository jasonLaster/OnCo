import type { PaperInput } from "@/lib/schema";

export const papersPool691: PaperInput[] = [
  {
    id: "paper-ortolan-tnbc-nac-ctdna-esmoopen-2021",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Blood-based genomics of triple-negative breast cancer progression in patients treated with neoadjuvant chemotherapy",
    journal: "ESMO Open",
    authors: "Ortolan E, Appierto V, Silvestri M, et al.",
    year: 2021,
    pmid: "33743331",
    doi: "10.1016/j.esmoop.2021.100086",
    paperType: "observational",
    studyRole: "primary-report",
    participants: 42,
    cancers: ["tnbc"],
    drugs: [],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8010400/",
      },
    ],
    tldr: "In a prospective single-centre cohort of patients with non-metastatic triple-negative breast cancer receiving neoadjuvant chemotherapy (42 enrolled, 31 in the study cohort, 23 evaluable for post-neoadjuvant ctDNA), post-neoadjuvant ctDNA positivity was associated with lower 2-year event-free survival (40.0% versus 83.9%; unadjusted HR 2.65, 95% CI 0.74 to 9.44; adjusted HR 1.91, 95% CI 0.51 to 7.08), though both confidence intervals crossed no effect.",
    summary:
      "Forty-two patients with non-metastatic triple-negative breast cancer receiving neoadjuvant chemotherapy at Fondazione IRCCS Istituto Nazionale dei Tumori in Milan were prospectively enrolled between 2013 and 2017. Thirty-one patients had primary tumour targeted sequencing and at least two serial blood samples, and 26 had personalized droplet digital PCR ctDNA assays tracked across 168 plasma samples before, during, and after neoadjuvant chemotherapy and during post-operative follow-up. Circulating tumour cells were also isolated and profiled by low-pass whole-genome sequencing in six relapsed patients.",
    whatItMeans:
      "Detectable ctDNA after neoadjuvant chemotherapy or during post-operative surveillance identified patients at higher risk of relapse in this small cohort, and serial post-operative ctDNA detection preceded overt metastases by a mean of 8.9 months in three patients who converted to ctDNA-positive during follow-up. However, the small sample size produced wide confidence intervals that crossed no effect, and larger prospective validation is needed.",
    caveats: [
      "Small single-centre observational cohort (42 enrolled, 31 in the study cohort, 23 evaluable for post-neoadjuvant ctDNA, 13 evaluable pre-neoadjuvant), resulting in wide confidence intervals that cross no effect for both unadjusted (HR 2.65, 95% CI 0.74 to 9.44) and adjusted (HR 1.91, 95% CI 0.51 to 7.08) event-free survival hazard ratios.",
      "The abstract and Results section print conflicting 2-year event-free survival estimates for post-neoadjuvant ctDNA status: 44.4% (95% CI 21.4% to 92.3%) versus 77.4% (95% CI 57.8% to 100%) in the abstract, compared with 40.0% (95% CI 18.7% to 85.5%) versus 83.9% (95% CI 65.7% to 100%) in the Results section.",
      "This extraction covers the main article and Table 1; supplementary files (mmc1–mmc8) were not extracted.",
    ],
    findings: [
      "Pre-neoadjuvant ctDNA was detected in 10 of 13 evaluable patients (77%) and post-neoadjuvant ctDNA in 10 of 23 evaluable patients (43%); pathological complete response (ypT0N0) occurred in 4 of 31 study-cohort patients (12.9%).",
      "In the Results text, 2-year event-free survival was 40.0% (95% CI 18.7% to 85.5%; n = 10) for post-neoadjuvant ctDNA-positive patients versus 83.9% (95% CI 65.7% to 100%; n = 13) for undetectable ctDNA (unadjusted Firth Cox HR 2.65, 95% CI 0.74 to 9.44; adjusted HR 1.91, 95% CI 0.51 to 7.08).",
      "Baseline pre-neoadjuvant ctDNA status showed 2-year event-free survival of 57.1% (95% CI 32.6% to 100%; n = 10) for detectable ctDNA versus 66.7% (95% CI 30.0% to 100%; n = 3) for undetectable ctDNA.",
      "During post-operative follow-up (n = 24), detectable ctDNA (persistence or reappearance) had a positive predictive value of 85.7% (6 of 7) for relapse, and persistently undetectable ctDNA had a negative predictive value of 82.3% (14 of 17).",
    ],
  },
  {
    id: "paper-bastien-pam50-geicam9906-bmcmedgenomics-2012",
    kind: "paper",
    asOf: "2026-12-20",
    name: "PAM50 Breast Cancer Subtyping by RT-qPCR and Concordance with Standard Clinical Molecular Markers",
    journal: "BMC Medical Genomics",
    authors: "Bastien RRL, Rodríguez-Lescure Á, Ebbert MTW, et al.",
    year: 2012,
    pmid: "23035882",
    doi: "10.1186/1755-8794-5-44",
    paperType: "rct",
    studyRole: "biomarker-substudy",
    participants: 814,
    cancers: ["breast-cancer"],
    drugs: ["fluorouracil", "epirubicin", "cyclophosphamide", "paclitaxel", "tamoxifen"],
    trials: [],
    registrations: [
      {
        id: "NCT00129922",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT00129922",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3487945/",
      },
    ],
    tldr: "In 814 primary invasive breast cancers from the GEICAM/9906 phase 3 trial, RT-qPCR single-gene scores agreed closely with central IHC/CISH (AUC 0.90 for ESR1/ER, 0.90 for PGR/PR, 0.95 for ERBB2/HER2), but standard 3-marker IHC subtyping poorly matched PAM50 intrinsic subtypes (only 56% of IHC triple-negative tumours were Basal-like and 61% of clinical HER2-positive tumours were HER2-enriched), and ESR1 gene expression replaced ER IHC in the stepwise multivariate Cox model for overall survival (HR 0.630, 95% CI 0.438 to 0.906; P = 0.013).",
    summary:
      "This biomarker validation study developed a 154-sample RT-qPCR PAM50 training set and evaluated PAM50 intrinsic subtyping and quantitative ESR1, PGR, ERBB2, and proliferation scores in an independent test set of 814 node-positive primary invasive breast cancers from the randomised phase 3 GEICAM/9906 trial (adjuvant FEC versus FEC followed by paclitaxel, with adjuvant tamoxifen for IHC hormone-receptor-positive disease). Central IHC (using a 10% nuclei staining cut-off for ER and PR) and CISH for equivocal HER2 were compared against RT-qPCR gene expression scores and PAM50 subtypes, and both marker sets were tested in univariate and stepwise multivariate Cox models for overall survival.",
    whatItMeans:
      "Standard three-marker IHC panels do not reliably reproduce PAM50 intrinsic subtypes: nearly one-third of IHC triple-negative tumours were HER2-enriched rather than Basal-like, and one-third of clinical HER2-positive tumours were Luminal B. In GEICAM/9906, quantitative ESR1 gene expression retained independent prognostic value for overall survival when entered alongside central ER IHC.",
    caveats: [
      "Central IHC defined ER and PR positivity using a 10% stained-nuclei cut-off rather than the 1% ASCO/CAP threshold, which may increase discordance between IHC and ESR1 RT-qPCR in borderline cases.",
      "Table 6 does not state the overall survival time origin, median follow-up duration, total death count, or exact fitted sample size for the stepwise multivariate Cox model (59 of 814 tumours had unknown grade GX); additionally, the printed multivariate P value for nodal status (>3 vs 1–3) is rounded to 0.000.",
      "The abstract rounds Basal-like prevalence among IHC triple-negative tumours to 57%, whereas both the Results text and Table 5 report 56% (57 of 101).",
      "Table 4 prints Luminal A high proliferation as 57 (11%) out of n = 277 (whereas 57/277 is 20.6%), and this percentage is repeated in the abstract.",
      "This extraction covers the main article and Tables 1–6; supplementary files (Additional files 1–9) were not extracted.",
    ],
    findings: [
      "Continuous RT-qPCR gene expression scores in GEICAM/9906 (n = 814) showed high discrimination against central binary IHC/CISH calls: AUC = 0.90 for ESR1/ER, AUC = 0.90 for PGR/PR, and AUC = 0.95 for ERBB2/HER2.",
      "Among IHC/CISH triple-negative tumours (n = 101), 56% (57 of 101) were PAM50 Basal-like and 30% (30 of 101) were HER2-enriched; among clinically HER2-positive tumours (n = 113), 61% (69 of 113) were HER2-enriched and 33% (37 of 113) were Luminal B; among PAM50 Luminal (A/B) tumours (n = 538), 92% (497 of 538) were ER-positive by IHC.",
      "In univariate Cox models for overall survival in GEICAM/9906 (n = 814), FEC-P versus FEC had HR 0.708 (95% CI 0.528 to 0.948; P = 0.021), ER-positive by IHC had HR 0.619 (95% CI 0.449 to 0.855; P = 0.004), ESR1-positive by gene expression had HR 0.536 (95% CI 0.387 to 0.741; P < 0.001), and clinical HER2-positive had HR 1.389 (95% CI 0.9532 to 2.024; P = 0.0872).",
      "In the backward/forward stepwise multivariate Cox model for overall survival, ESR1 by gene expression remained significant (HR 0.630, 95% CI 0.438 to 0.906; P = 0.013) alongside FEC-P versus FEC (HR 0.734, 95% CI 0.543 to 0.993; P = 0.045), >3 versus 1–3 positive nodes (HR 1.882, 95% CI 1.391 to 2.546), and tumour size >2 cm versus <=2 cm (HR 1.724, 95% CI 1.224 to 2.427; P = 0.002), while ER by IHC and clinical HER2 were not selected.",
    ],
  },
];
